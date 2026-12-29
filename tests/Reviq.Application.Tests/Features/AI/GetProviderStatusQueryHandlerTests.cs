using Reviq.Application.Features.AI.Queries;
using Reviq.Application.Interfaces;
using Reviq.Domain.Enums;
using Reviq.Domain.ValueObjects;

namespace Reviq.Application.Tests.Features.AI;

public class GetProviderStatusQueryHandlerTests
{
    [Fact]
    public async Task Handle_ProviderNeverResponds_ReportsUnavailable()
    {
        var handler = new GetProviderStatusQueryHandler(new HangingProvider(), localAIService: null!);

        var status = await handler.Handle(new GetProviderStatusQuery("Ollama"), CancellationToken.None)
            .AsTask().WaitAsync(TimeSpan.FromSeconds(15));

        Assert.NotNull(status);
        Assert.False(status.Available);
    }

    private sealed class HangingProvider : IAIProvider, IAIProviderFactory
    {
        public ProviderName Name => ProviderName.Ollama;
        public string CurrentModel => "";

        public async Task<bool> IsAvailableAsync(CancellationToken ct = default)
        {
            await Task.Delay(Timeout.Infinite, ct);
            return true;
        }

        public Task<List<string>> GetAvailableModelsAsync() => throw new NotSupportedException();
        public Task<string> ReviewCodeAsync(string code, string language, string filePath, IList<string>? categories = null)
            => throw new NotSupportedException();

        public IAIProvider GetCurrent() => this;
        public IAIProvider GetProvider(ProviderName name) => this;
        public void SetCurrent(ProviderName name) => throw new NotSupportedException();
        public void SetModel(string model) => throw new NotSupportedException();
        public IEnumerable<ProviderInfo> GetConfiguredProviders() => [new(ProviderName.Ollama, ProviderType.Local)];
    }
}
