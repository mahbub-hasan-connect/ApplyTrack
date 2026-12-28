using ApplyTrack.Application.Common.Exceptions;
using ApplyTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace ApplyTrack.Api.ExceptionHandling;

/// <summary>Turns a change that came too late (see <see cref="ConflictException"/>) into a 409 with a ProblemDetails body.</summary>
/// <param name="problemDetailsService">Writes responses in the RFC 9457 ProblemDetails format.</param>
internal sealed class ConflictExceptionHandler(IProblemDetailsService problemDetailsService) : IExceptionHandler
{
    /// <inheritdoc />
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var detail = exception is ConflictException ? exception.Message
            : DatabaseConflict.Is(exception) ? "This was changed at the same moment somewhere else. Reload the page and try again."
            : null;
        if (detail is null)
        {
            return false; // Not ours: let the next handler (or the default 500) deal with it.
        }

        httpContext.Response.StatusCode = StatusCodes.Status409Conflict;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "Changed elsewhere",
                Detail = detail
            }
        });
    }
}
