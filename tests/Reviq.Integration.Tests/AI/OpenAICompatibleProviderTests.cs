using Microsoft.Extensions.Logging.Abstractions;
using Reviq.Infrastructure.AI.Providers;
using Reviq.Infrastructure.Configuration;

namespace Reviq.Integration.Tests.AI;

public class OpenAICompatibleProviderTests
{
    [Theory]
    [InlineData("https://api.example.com/v1")]
    [InlineData("https://api.example.com/v1/")]
    public async Task Requests_KeepBaseUrlPath(string baseUrl)
    {
        var handler = new StubHttpHandler("""{ "data": [], "choices": [{ "message": { "content": "ok" } }] }""");
        var provider = new OpenAIProvider(new HttpClient(handler), NullLogger<OpenAIProvider>.Instance,
            new ProviderConfig { BaseUrl = baseUrl });

        await provider.IsAvailableAsync();
        await provider.GetAvailableModelsAsync();
        await provider.ReviewCodeAsync("code", "C#", "a.cs");

        Assert.Equal(
        [
            "https://api.example.com/v1/models",
            "https://api.example.com/v1/models",
            "https://api.example.com/v1/chat/completions"
        ], handler.RequestedUrls);
    }
}
