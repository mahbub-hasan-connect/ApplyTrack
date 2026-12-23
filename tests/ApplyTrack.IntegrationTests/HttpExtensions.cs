using System.Net;
using System.Net.Http.Json;

namespace ApplyTrack.IntegrationTests;

/// <summary>Short helpers so tests read as "send this, expect that".</summary>
internal static class HttpExtensions
{
    /// <summary>Sends a request and returns the response body.</summary>
    public static async Task<T> SendAsync<T>(this HttpClient client, HttpMethod method, string url, object? body = null)
    {
        using var response = await client.RequestAsync(method, url, body);
        Assert.True(response.IsSuccessStatusCode, $"{method} {url} gave {(int)response.StatusCode}: {await response.Content.ReadAsStringAsync()}");
        return (await response.Content.ReadFromJsonAsync<T>(ApiFixture.Json))!;
    }

    public static Task<T> ReadAsync<T>(this HttpClient client, string url) => client.SendAsync<T>(HttpMethod.Get, url);

    /// <summary>Sends a request and checks only its status code.</summary>
    public static async Task ExpectAsync(this HttpClient client, HttpStatusCode expected, HttpMethod method, string url, object? body = null)
    {
        using var response = await client.RequestAsync(method, url, body);
        Assert.True(expected == response.StatusCode, $"{method} {url} gave {(int)response.StatusCode}, expected {(int)expected}.");
    }

    private static Task<HttpResponseMessage> RequestAsync(this HttpClient client, HttpMethod method, string url, object? body) =>
        client.SendAsync(new HttpRequestMessage(method, url)
        {
            Content = body is null ? null : JsonContent.Create(body, body.GetType(), options: ApiFixture.Json)
        });
}
