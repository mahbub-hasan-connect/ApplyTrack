using ApplyTrack.Application.Common.Interfaces;
using ApplyTrack.Infrastructure.Export;
using ApplyTrack.Infrastructure.Identity;
using ApplyTrack.Infrastructure.Persistence;
using ApplyTrack.Infrastructure.Persistence.Repositories;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ApplyTrack.Infrastructure;

/// <summary>Registers the Infrastructure layer's services: database, accounts and tokens.</summary>
public static class DependencyInjection
{
    /// <summary>Name of the connection string in configuration (User Secrets in development).</summary>
    public const string ConnectionStringName = "Default";

    /// <summary>Adds all Infrastructure services to the container.</summary>
    /// <param name="services">The service collection to add to.</param>
    /// <param name="configuration">App configuration, used to read the connection string.</param>
    /// <returns>The same collection, so calls can be chained.</returns>
    /// <exception cref="InvalidOperationException">When the connection string is missing.</exception>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString(ConnectionStringName);
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            // Fail fast with a clear message instead of a confusing SQL error later.
            throw new InvalidOperationException(
                $"Connection string '{ConnectionStringName}' is missing. Add it to the API's User Secrets (see README).");
        }

        // One shared clock for the whole app; tests can replace it with a fixed time.
        services.AddSingleton(TimeProvider.System);

        services.AddDbContext<AppDbContext>(options =>
            options.UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure()));

        // AddIdentityCore (not the full AddIdentity) because the app uses tokens, not cookies or roles.
        services
            .AddIdentityCore<ApplicationUser>(options =>
            {
                options.Password.RequiredLength = 8;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequireUppercase = true;
                options.Password.RequireLowercase = true;
                options.Password.RequireDigit = true;

                options.User.RequireUniqueEmail = true;
                // The user name is the email, which can hold any character. The email itself is validated.
                options.User.AllowedUserNameCharacters = string.Empty;

                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
            })
            .AddEntityFrameworkStores<AppDbContext>();

        services.Configure<JwtSettings>(configuration.GetSection(JwtSettings.SectionName));
        services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
        services.AddScoped<IUserAccountService, UserAccountService>();

        services.AddScoped<IJobApplicationRepository, JobApplicationRepository>();
        services.AddScoped<ICvVersionRepository, CvVersionRepository>();
        services.AddScoped<ICvDocumentRepository, CvDocumentRepository>();
        services.AddScoped<IStarStoryRepository, StarStoryRepository>();
        services.AddScoped<INotificationRepository, NotificationRepository>();
        services.AddSingleton<IExcelWriter, ExcelWriter>();

        return services;
    }
}
