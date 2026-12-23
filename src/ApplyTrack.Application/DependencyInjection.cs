using ApplyTrack.Application.Features.Auth;
using Microsoft.Extensions.DependencyInjection;

namespace ApplyTrack.Application;

/// <summary>Registers the Application layer's services. The API calls this once at startup.</summary>
public static class DependencyInjection
{
    /// <summary>Adds all Application layer services to the container.</summary>
    /// <param name="services">The service collection to add to.</param>
    /// <returns>The same collection, so calls can be chained.</returns>
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<AuthService>();
        return services;
    }
}
