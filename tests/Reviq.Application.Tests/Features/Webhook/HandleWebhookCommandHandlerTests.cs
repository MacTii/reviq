using Microsoft.Extensions.Logging.Abstractions;
using Reviq.Application.Features.Webhook;
using Reviq.Application.Features.Webhook.Commands;
using Reviq.Application.Interfaces;
using Reviq.Domain.Entities;
using Reviq.Domain.Interfaces;

namespace Reviq.Application.Tests.Features.Webhook;

public class HandleWebhookCommandHandlerTests
{
    private readonly FakeGitHost _gitHost = new();

    [Fact]
    public async Task Handle_NoFileCouldBeReviewed_CommentsButSetsNoStatus()
    {
        await HandleAsync([]);

        Assert.Contains("could not be completed", Assert.Single(_gitHost.Comments));
        Assert.Empty(_gitHost.Statuses);
    }

    [Theory]
    [InlineData(90, true)]
    [InlineData(40, false)]
    public async Task Handle_ReviewedFiles_SetsStatusFromScore(int score, bool expected)
    {
        await HandleAsync([new WebhookFileResult("a.cs", score, [])]);

        Assert.Single(_gitHost.Comments);
        Assert.Equal([expected], _gitHost.Statuses);
    }

    private async Task HandleAsync(IReadOnlyList<WebhookFileResult> results)
    {
        var handler = new HandleWebhookCommandHandler(
            _gitHost, new FakeReviewer(results), NullLogger<HandleWebhookCommandHandler>.Instance);
        var payload = new WebhookPayload("gitlab", "opened", "group/project", 1, "abc", "token");

        await handler.Handle(new HandleWebhookCommand(payload), CancellationToken.None);
    }

    private sealed class FakeReviewer(IReadOnlyList<WebhookFileResult> results) : IPrFileReviewer
    {
        public Task<IReadOnlyList<WebhookFileResult>> ReviewAsync(
            IEnumerable<PrFile> files, string token, CancellationToken cancellationToken = default)
            => Task.FromResult(results);
    }

    private sealed class FakeGitHost : IGitHostProvider, IGitHostProviderFactory
    {
        public List<string> Comments { get; } = [];
        public List<bool> Statuses { get; } = [];

        public IGitHostProvider Create(string platform) => this;

        public Task PostReviewCommentAsync(string repoFullName, int prNumber, string body, string token)
        {
            Comments.Add(body);
            return Task.CompletedTask;
        }

        public Task SetCommitStatusAsync(string repoFullName, string commitSha, bool success, string description, string token)
        {
            Statuses.Add(success);
            return Task.CompletedTask;
        }

        public Task<List<PrFile>> GetPrFilesAsync(string repoFullName, int prNumber, string token)
            => Task.FromResult(new List<PrFile> { new("a.cs", "", "https://example.test/a.cs", "modified") });
    }
}
