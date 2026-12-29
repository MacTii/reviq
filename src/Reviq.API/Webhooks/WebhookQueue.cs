using Reviq.Domain.Entities;
using System.Threading.Channels;

namespace Reviq.API.Webhooks;

// Bounded so that a burst of webhooks waits for room instead of growing memory without limit.
public sealed class WebhookQueue : IWebhookQueue
{
    private readonly Channel<WebhookPayload> _channel = Channel.CreateBounded<WebhookPayload>(
        new BoundedChannelOptions(100) { FullMode = BoundedChannelFullMode.Wait });

    public ValueTask EnqueueAsync(WebhookPayload payload, CancellationToken ct = default) =>
        _channel.Writer.WriteAsync(payload, ct);

    public ValueTask<WebhookPayload> DequeueAsync(CancellationToken ct) =>
        _channel.Reader.ReadAsync(ct);
}
