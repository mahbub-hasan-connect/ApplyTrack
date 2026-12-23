using ApplyTrack.Api.Extensions;
using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Application.Features.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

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
    public async Task<ActionResult<AuthResponse>> SignUp(SignUpRequest request) =>
        Ok(await authService.SignUpAsync(request));

    /// <summary>Signs in. Every failure gives the same message, so it does not reveal which emails exist.</summary>
    [HttpPost("login")]
    [AllowAnonymous]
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
}
