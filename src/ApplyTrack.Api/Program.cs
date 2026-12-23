using System.Text.Json.Serialization;
using ApplyTrack.Api.ExceptionHandling;

var builder = WebApplication.CreateBuilder(args);

// ---- Services ----------------------------------------------------------------
builder.Services.AddSingleton(TimeProvider.System);

// Enums are sent as readable text ("Applied", "Offer") instead of numbers (1, 4).
builder.Services
    .AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

// Consistent error responses (ProblemDetails) for every failure:
// broken business rule → 400, not found → 404, anything else → 500.
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<DomainExceptionHandler>();
builder.Services.AddExceptionHandler<NotFoundExceptionHandler>();

// Generates the OpenAPI description at /openapi/v1.json.
builder.Services.AddOpenApi();

var app = builder.Build();

// ---- HTTP pipeline (order matters) -------------------------------------------
app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    // Swagger UI reads the built-in OpenAPI document; open http://localhost:5261/swagger
    app.UseSwaggerUI(options => options.SwaggerEndpoint("/openapi/v1.json", "ApplyTrack API v1"));
}

app.MapControllers();

await app.RunAsync();
