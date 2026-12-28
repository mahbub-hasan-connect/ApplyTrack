using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Application.Features.Auth;
using ApplyTrack.Domain.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ApplyTrack.Api.Controllers;

/// <summary>Sign-up, login and the signed-in person's own details.</summary>
/// <param name="authService">The use-case service this controller delegates to.</param>
[ApiController]
[Route("api/auth")]
public sealed class AuthController(AuthService authService) : ControllerBase
{
    /// <summary>Creates an account and signs in.</summary>
    [HttpPost("signup")]
    [AllowAnonymous]
    [EnableRateLimiting(AuthRateLimits.SignUp)]
    public async Task<ActionResult<AuthResponse>> SignUp(SignUpRequest request) =>
        Ok(await authService.SignUpAsync(request));

    /// <summary>Signs in. Every failure gives the same message, so it does not reveal which emails exist.</summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(AuthRateLimits.SignIn)]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var response = await authService.LoginAsync(request);
        return response is null
            ? Problem(statusCode: StatusCodes.Status401Unauthorized, title: "Not signed in", detail: "Invalid email or password.")
            : Ok(response);
    }

    /// <summary>The signed-in person's details.</summary>
    [HttpGet("me")]
    public async Task<ActionResult<UserAccount>> GetMe() => Ok(await authService.GetMeAsync(User.GetUserId()));

    /// <summary>Changes the signed-in person's name.</summary>
    [HttpPut("me")]
    public async Task<ActionResult<UserAccount>> UpdateMe(UpdateMeRequest request) =>
        Ok(await authService.UpdateMeAsync(User.GetUserId(), request));

    /// <summary>Changes the password. Every other device is signed out, and this one continues with the new token.</summary>
    [HttpPut("me/password")]
    public async Task<ActionResult<AuthResponse>> ChangePassword(ChangePasswordRequest request) =>
        Ok(await authService.ChangePasswordAsync(User.GetUserId(), request));

    /// <summary>The signed-in person's own photo. Nobody else can ask for it.</summary>
    [HttpGet("me/photo")]
    public async Task<IActionResult> GetPhoto(CancellationToken cancellationToken)
    {
        var photo = await authService.GetPhotoAsync(User.GetUserId(), cancellationToken);
        Response.Headers.CacheControl = "private, no-store";
        Response.Headers.XContentTypeOptions = "nosniff";
        return File(photo.Content, photo.ContentType);
    }

    /// <summary>Replaces the photo. The body is the picture itself.</summary>
    [HttpPut("me/photo")]
    [Consumes("image/jpeg", "image/png")]
    [RequestSizeLimit(AuthService.PhotoMaxBytes + 1024)]
    public async Task<ActionResult<UserAccount>> SetPhoto(CancellationToken cancellationToken)
    {
        using var content = new MemoryStream();
        try
        {
            await Request.Body.CopyToAsync(content, cancellationToken);
        }
        catch (BadHttpRequestException exception) when (exception.StatusCode == StatusCodes.Status413PayloadTooLarge)
        {
            throw new DomainException(AuthService.PhotoTooLarge);
        }

        return Ok(await authService.SetPhotoAsync(User.GetUserId(), content.ToArray(), cancellationToken));
    }

    /// <summary>Removes the photo.</summary>
    [HttpDelete("me/photo")]
    public async Task<ActionResult<UserAccount>> RemovePhoto(CancellationToken cancellationToken) =>
        Ok(await authService.RemovePhotoAsync(User.GetUserId(), cancellationToken));
}
