using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using ApplyTrack.Application.Common.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace ApplyTrack.IntegrationTests;

/// <summary>Who gets in: every address needs a token, and only a token that the API made itself counts.</summary>
[Collection(ApiCollection.Name)]
public sealed class AccessTests(ApiFixture api)
{
    [Fact]
    public async Task Every_address_except_three_needs_a_token()
    {
        var client = api.CreateClient();
        var open = new List<string>();

        // Read from the running API, so a new address is checked without a change here.
        var endpoints = api.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .OfType<RouteEndpoint>()
            .Where(e => e.Metadata.GetMetadata<ControllerActionDescriptor>() is not null)
            .ToList();
        Assert.True(endpoints.Count > 40, $"Only {endpoints.Count} addresses were found.");

        foreach (var endpoint in endpoints)
        {
            var method = endpoint.Metadata.GetRequiredMetadata<HttpMethodMetadata>().HttpMethods.Single();
            var route = $"/{endpoint.RoutePattern.RawText}";
            if (endpoint.Metadata.GetMetadata<IAllowAnonymous>() is not null)
            {
                open.Add($"{method} {route}");
                continue;
            }

            var url = string.Join('/', route.Split('/').Select(part => part.StartsWith('{') ? Guid.NewGuid().ToString() : part));
            using var request = new HttpRequestMessage(new HttpMethod(method), url);
            if (endpoint.Metadata.GetMetadata<ConsumesAttribute>() is { } consumes)
            {
                request.Content = new ByteArrayContent([]) { Headers = { ContentType = new(consumes.ContentTypes[0]) } };
            }

            using var response = await client.SendAsync(request);
            Assert.True(response.StatusCode == HttpStatusCode.Unauthorized, $"{method} {url} gave {(int)response.StatusCode} without a token.");
        }

        Assert.Equal(["GET /api/Status", "POST /api/auth/login", "POST /api/auth/signup"], open.Order(StringComparer.Ordinal));
    }

    [Fact]
    public async Task Only_a_token_made_by_this_api_that_is_still_valid_is_accepted()
    {
        var user = await api.NewUserAsync();
        var userId = (await user.ReadAsync<UserAccount>("/api/auth/me")).Id;
        var session = new JwtSecurityTokenHandler().ReadJwtToken(user.DefaultRequestHeaders.Authorization!.Parameter).Claims.Single(c => c.Type == "session").Value;

        Assert.Equal(HttpStatusCode.OK, await StatusWith(Token()));
        Assert.Equal(HttpStatusCode.Unauthorized, await StatusWith(Token(key: new string('x', 64))));
        Assert.Equal(HttpStatusCode.Unauthorized, await StatusWith(Token(key: null)));
        Assert.Equal(HttpStatusCode.Unauthorized, await StatusWith(Token(issuer: "Someone")));
        Assert.Equal(HttpStatusCode.Unauthorized, await StatusWith(Token(audience: "Something")));
        Assert.Equal(HttpStatusCode.Unauthorized, await StatusWith(Token(expiresInMinutes: -2)));
        Assert.Equal(HttpStatusCode.Unauthorized, await StatusWith(Token(sessionKey: "of an old password")));

        string Token(string? key = "", string issuer = "ApplyTrack", string audience = "ApplyTrackClients", int expiresInMinutes = 5, string? sessionKey = null)
        {
            var signature = key is null
                ? null
                : new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key.Length == 0 ? ApiFixture.JwtKey : key)), SecurityAlgorithms.HmacSha256);
            return new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(
                issuer, audience, [new Claim(ClaimTypes.NameIdentifier, userId.ToString()), new Claim("session", sessionKey ?? session)],
                expires: DateTime.UtcNow.AddMinutes(expiresInMinutes), signingCredentials: signature));
        }

        async Task<HttpStatusCode> StatusWith(string token)
        {
            var client = api.CreateClient();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
            return (await client.GetAsync("/api/auth/me")).StatusCode;
        }
    }
}
