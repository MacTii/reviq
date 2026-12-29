using Reviq.Domain.Enums;
using Reviq.Infrastructure.Git;
using System.Diagnostics;

namespace Reviq.Integration.Tests.Git;

public sealed class GitServiceTests : IDisposable
{
    private readonly string _repo = Directory.CreateTempSubdirectory("reviq-tests-").FullName;
    private readonly GitService _git = new();

    public GitServiceTests()
    {
        Git("init", "-q");
        Commit("first.cs");
    }

    [Fact]
    public async Task LastCommit_WithoutParent_ReturnsAllCommittedFiles()
    {
        var info = await _git.GetRepoInfoAsync(_repo);

        Assert.Equal(["first.cs"], info.ChangedFiles);
    }

    [Fact]
    public async Task LastCommit_ReturnsOnlyFilesFromThatCommit()
    {
        Commit("zażółć.cs");

        var info = await _git.GetRepoInfoAsync(_repo);

        Assert.Equal(["zażółć.cs"], info.ChangedFiles);
    }

    [Fact]
    public async Task Uncommitted_CleanRepo_ReturnsNoFiles()
    {
        var info = await _git.GetRepoInfoAsync(_repo, DiffScope.Uncommitted);

        Assert.True(info.IsValid);
        Assert.Empty(info.ChangedFiles);
    }

    [Fact]
    public async Task Uncommitted_IncludesUntrackedFiles()
    {
        File.WriteAllText(Path.Combine(_repo, "new.cs"), "x");

        var info = await _git.GetRepoInfoAsync(_repo, DiffScope.Uncommitted);

        Assert.Equal(["new.cs"], info.ChangedFiles);
    }

    [Fact]
    public async Task CommitHash_CannotInjectSeparateGitOptions()
    {
        await _git.GetRepoInfoAsync(_repo, commitHash: "--output=injected.txt HEAD");

        Assert.Empty(Directory.GetFiles(_repo, "injected*"));
    }

    public void Dispose()
    {
        // Git marks object files read-only, which makes a plain recursive delete fail on Windows.
        foreach (var file in Directory.GetFiles(_repo, "*", SearchOption.AllDirectories))
            File.SetAttributes(file, FileAttributes.Normal);
        Directory.Delete(_repo, recursive: true);
    }

    private void Commit(string fileName)
    {
        File.WriteAllText(Path.Combine(_repo, fileName), "x");
        Git("add", ".");
        Git("-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false",
            "commit", "-q", "-m", "test");
    }

    private void Git(params string[] arguments)
    {
        using var process = Process.Start(new ProcessStartInfo("git", arguments) { WorkingDirectory = _repo })!;
        process.WaitForExit();
        Assert.Equal(0, process.ExitCode);
    }
}
