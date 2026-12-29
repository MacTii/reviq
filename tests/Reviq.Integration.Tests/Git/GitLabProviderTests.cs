using Microsoft.Extensions.Options;
using Reviq.Infrastructure.Configuration;
using Reviq.Infrastructure.Git;

namespace Reviq.Integration.Tests.Git;

public class GitLabProviderTests
{
    [Fact]
    public async Task GetPrFilesAsync_ReturnsDownloadUrlAndStatus()
    {
        var handler = new StubHttpHandler("""
            [
              { "new_path": "src/a b.cs", "new_file": true, "deleted_file": false },
              { "new_path": "old.cs", "new_file": false, "deleted_file": true }
            ]
            """);
        var options = Options.Create(new GitOptions { GitLab = new GitLabOptions { BaseUrl = "https://gitlab.test/api/v4" } });
        var provider = new GitLabProvider(new HttpClient(handler), options);

        var files = await provider.GetPrFilesAsync("group/project", 7, "token");

        Assert.Equal(
            "https://gitlab.test/api/v4/projects/group%2Fproject/repository/files/src%2Fa%20b.cs/raw?ref=refs/merge-requests/7/head",
            files[0].RawUrl);
        Assert.Equal(["added", "removed"], files.Select(f => f.Status));
    }
}
