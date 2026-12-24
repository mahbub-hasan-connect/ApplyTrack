namespace ApplyTrack.Api.Extensions;

/// <summary>
/// Serves the built website from wwwroot, so a public site needs one address for the pages and the API.
/// During development Vite serves the pages and wwwroot does not exist.
/// </summary>
public static class WebsiteExtensions
{
    /// <summary>Tells the browser not to guess file types, not to show the site inside another one, and to keep addresses private.</summary>
    /// <param name="app">The app.</param>
    public static void UseSecurityHeaders(this WebApplication app) => app.Use(async (context, next) =>
    {
        var headers = context.Response.Headers;
        headers.XContentTypeOptions = "nosniff";
        headers.XFrameOptions = "DENY";
        headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
        headers.ContentSecurityPolicy = "frame-ancestors 'none'; object-src 'none'; base-uri 'self'";
        await next();
    });

    /// <summary>Sends the files of the website. File names in /assets change with their content, so a browser may keep them.</summary>
    /// <param name="app">The app.</param>
    public static void UseWebsiteFiles(this WebApplication app) => app.UseStaticFiles(new StaticFileOptions
    {
        OnPrepareResponse = file => file.Context.Response.Headers.CacheControl =
            file.Context.Request.Path.StartsWithSegments("/assets") ? "public, max-age=31536000, immutable" : "no-cache"
    });

    /// <summary>Any address that is not an API call opens the website, which then shows the right page.</summary>
    /// <param name="app">The app.</param>
    public static void MapWebsite(this WebApplication app)
    {
        app.MapFallback("/api/{*path}", () => Results.Problem(statusCode: StatusCodes.Status404NotFound)).AllowAnonymous();
        if (app.Environment.WebRootFileProvider.GetFileInfo("index.html").Exists)
        {
            app.MapFallbackToFile("index.html", new StaticFileOptions
            {
                OnPrepareResponse = file => file.Context.Response.Headers.CacheControl = "no-cache"
            }).AllowAnonymous();
        }
    }
}
