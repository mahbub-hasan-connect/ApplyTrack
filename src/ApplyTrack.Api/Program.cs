using System.Text;
using System.Text.Json.Serialization;
using ApplyTrack.Api.ExceptionHandling;
using ApplyTrack.Api.Extensions;
using ApplyTrack.Api.OpenApi;
using ApplyTrack.Application;
using ApplyTrack.Infrastructure;
using ApplyTrack.Infrastructure.Identity;
using ApplyTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// ---- Services ----------------------------------------------------------------
// Each layer registers its own services, so Program.cs stays short.
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

// Enums are sent as readable text ("Applied", "Offer"). Numbers are refused.
builder.Services
    .AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));

// Consistent error responses (ProblemDetails) for every failure:
// broken business rule → 400, not found → 404, anything else → 500.
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<DomainExceptionHandler>();
builder.Services.AddExceptionHandler<NotFoundExceptionHandler>();

// Generates the OpenAPI description at /openapi/v1.json, with an Authorize button for the token.
builder.Services.AddOpenApi(options => options.AddDocumentTransformer<BearerSecuritySchemeTransformer>());

// ---- Authentication: validate the tokens issued by our own /api/auth/login ------
var jwtSettings = builder.Configuration.GetSection(JwtSettings.SectionName).Get<JwtSettings>() ?? new JwtSettings();
if (jwtSettings.Key.Length < 32)
{
    throw new InvalidOperationException(
        "Jwt:Key is missing or shorter than 32 characters. Add it to the API's User Secrets, or to the server's settings (see README).");
}

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options => options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidIssuer = jwtSettings.Issuer,
        ValidateAudience = true,
        ValidAudience = jwtSettings.Audience,
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.Key)),
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromMinutes(1)
    });

// Every endpoint needs a signed-in user unless it says [AllowAnonymous], so a new
// controller is private by default.
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

builder.Services.AddAuthRateLimits(builder.Configuration);

// A public site answers only over HTTPS. Set "RequireHttps" to false while a new host has no certificate yet.
var requireHttps = !builder.Environment.IsDevelopment() && builder.Configuration.GetValue("RequireHttps", true);
builder.Services.AddHttpsRedirection(options => options.HttpsPort = 443);

var app = builder.Build();

// A small host has no way to run "dotnet ef", so the app can bring its own database up to date.
if (app.Configuration.GetValue("Database:MigrateOnStart", false))
{
    using var scope = app.Services.CreateScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

// ---- HTTP pipeline (order matters) -------------------------------------------
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseSecurityHeaders();
if (requireHttps)
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseWebsiteFiles();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();

    // Swagger UI reads the built-in OpenAPI document; open http://localhost:5261/swagger
    app.UseSwaggerUI(options => options.SwaggerEndpoint("/openapi/v1.json", "ApplyTrack API v1"));
}

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapWebsite();

await app.RunAsync();
