using Reviq.Application.Features.Reviews.Commands;
using Reviq.Application.Features.Reviews.Validators;
using Reviq.Application.Requests;

namespace Reviq.Application.Tests.Features.Reviews;

public class RunReviewCommandValidatorTests
{
    [Theory]
    [InlineData(null, true)]
    [InlineData("", true)]
    [InlineData("71ea546", true)]
    [InlineData("--output=file", false)]
    [InlineData("HEAD --output=file", false)]
    public void CommitHash_AcceptsOnlyHexIds(string? commitHash, bool expected)
    {
        var command = new RunReviewCommand(new RunReviewRequest("C:/repo", CommitHash: commitHash));

        Assert.Equal(expected, new RunReviewCommandValidator().Validate(command).IsValid);
    }
}
