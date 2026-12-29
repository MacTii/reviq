using Microsoft.Extensions.Options;
using Reviq.Domain.Entities;
using Reviq.Domain.Interfaces;
using Reviq.Infrastructure.Configuration;
using System.Net.Http.Json;
using System.Text.Json;

namespace Reviq.Infrastructure.Git;

public sealed class GitLabProvider(HttpClient httpClient, IOptions<GitOptions> options)
    : IGitHostProvider
{
    private readonly GitOptions _opts = options.Value;

    public async Task PostReviewCommentAsync(
        string repoFullName, int prNumber, string body, string token)
    {
        SetAuth(token);
        var encoded = Uri.EscapeDataString(repoFullName);
        var response = await httpClient.PostAsJsonAsync(
            $"{_opts.GitLab.BaseUrl}/projects/{encoded}/merge_requests/{prNumber}/notes",
            new { body });
        response.EnsureSuccessStatusCode();
    }

    public async Task SetCommitStatusAsync(
        string repoFullName, string commitSha, bool success, string description, string token)
    {
        SetAuth(token);
        var encoded = Uri.EscapeDataString(repoFullName);
        var payload = new
        {
            state = success ? "success" : "failed",
            description,
            name = _opts.StatusContext
        };
        var response = await httpClient.PostAsJsonAsync(
            $"{_opts.GitLab.BaseUrl}/projects/{encoded}/statuses/{commitSha}",
            payload);
        response.EnsureSuccessStatusCode();
    }

    public async Task<List<PrFile>> GetPrFilesAsync(
        string repoFullName, int prNumber, string token)
    {
        SetAuth(token);
        var encoded = Uri.EscapeDataString(repoFullName);
        var response = await httpClient.GetAsync(
            $"{_opts.GitLab.BaseUrl}/projects/{encoded}/merge_requests/{prNumber}/diffs");

        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(json);

        return doc.RootElement.EnumerateArray().Select(f =>
        {
            var path = f.TryGetProperty("new_path", out var fn) ? fn.GetString() ?? "" : "";
            return new PrFile(
                FileName: path,
                Patch: f.TryGetProperty("diff", out var p) ? p.GetString() ?? "" : "",
                RawUrl: $"{_opts.GitLab.BaseUrl}/projects/{encoded}/repository/files/{Uri.EscapeDataString(path)}/raw?ref=refs/merge-requests/{prNumber}/head",
                Status: GetStatus(f));
        }).ToList();
    }

    private static string GetStatus(JsonElement file)
    {
        if (file.TryGetProperty("deleted_file", out var deleted) && deleted.GetBoolean()) return "removed";
        if (file.TryGetProperty("new_file", out var added) && added.GetBoolean()) return "added";
        return "modified";
    }

    private void SetAuth(string token)
    {
        httpClient.DefaultRequestHeaders.Remove("PRIVATE-TOKEN");
        httpClient.DefaultRequestHeaders.Add("PRIVATE-TOKEN", token);
    }
}