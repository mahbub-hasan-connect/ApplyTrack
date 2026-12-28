using ApplyTrack.Application.Features.Applications;
using ApplyTrack.Application.Features.Auth;
using ApplyTrack.Application.Features.Board;
using ApplyTrack.Application.Features.Calendar;
using ApplyTrack.Application.Features.CvDocuments;
using ApplyTrack.Application.Features.CvVersions;
using ApplyTrack.Application.Features.Dashboard;
using ApplyTrack.Application.Features.Export;
using ApplyTrack.Application.Features.FollowUps;
using ApplyTrack.Application.Features.Interviews;
using ApplyTrack.Application.Features.Notifications;
using ApplyTrack.Application.Features.Offers;
using ApplyTrack.Application.Features.StarStories;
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
        services.AddScoped<ApplicationService>();
        services.AddScoped<BoardService>();
        services.AddScoped<CalendarService>();
        services.AddScoped<CvVersionService>();
        services.AddScoped<CvDocumentService>();
        services.AddScoped<CvProfileService>();
        services.AddScoped<DashboardService>();
        services.AddScoped<ExportService>();
        services.AddScoped<FollowUpService>();
        services.AddScoped<InterviewService>();
        services.AddScoped<NotificationService>();
        services.AddScoped<OfferService>();
        services.AddScoped<StarStoryService>();
        return services;
    }
}
