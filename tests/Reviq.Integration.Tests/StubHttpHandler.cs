namespace Reviq.Integration.Tests;

internal sealed class StubHttpHandler(string responseBody) : HttpMessageHandler
{
    public List<string> RequestedUrls { get; } = [];

    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        RequestedUrls.Add(request.RequestUri!.AbsoluteUri);
        return Task.FromResult(new HttpResponseMessage { Content = new StringContent(responseBody) });
    }
}
