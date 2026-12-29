using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Reviq.Domain.Entities;
using Reviq.Domain.Enums;
using Reviq.Infrastructure.Persistence;

namespace Reviq.Integration.Tests.Persistence;

public class SqliteReviewRepositoryTests
{
    [Fact]
    public async Task SavedReview_IsReadBackWithUtcDateAndIssues()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        var options = new DbContextOptionsBuilder<ReviqDbContext>().UseSqlite(connection).Options;
        var review = new ReviewResult("label", "snippet",
            [new FileReview("a.cs", "C#", 80, [new ReviewIssue(IssueSeverity.Critical, IssueCategory.Security, "title", "description", 5)])],
            new ReviewSummary(1, 1, 0, 0, 80, "feedback"));

        await using (var db = new ReviqDbContext(options))
        {
            await db.Database.MigrateAsync();
            await new SqliteReviewRepository(db).SaveAsync(review);
        }

        await using var readDb = new ReviqDbContext(options);
        var loaded = await new SqliteReviewRepository(readDb).GetByIdAsync(review.ReviewId);

        Assert.NotNull(loaded);
        Assert.Equal(review.CreatedAt, loaded.CreatedAt);
        Assert.Equal(DateTimeKind.Utc, loaded.CreatedAt.Kind);
        Assert.Equal("title", loaded.Files[0].Issues[0].Title);
    }
}
