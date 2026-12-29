using FluentValidation;
using Reviq.Application.Features.Reviews.Commands;

namespace Reviq.Application.Features.Reviews.Validators;

public sealed class RunReviewCommandValidator : AbstractValidator<RunReviewCommand>
{
    public RunReviewCommandValidator()
    {
        RuleFor(x => x.Request.RepoPath)
            .NotEmpty().WithMessage("RepoPath is required.")
            .MaximumLength(500).WithMessage("RepoPath too long.");

        // The value ends up as a git argument, so anything that could be read as an option is rejected.
        RuleFor(x => x.Request.CommitHash)
            .Matches("^[0-9a-fA-F]{4,64}$").WithMessage("CommitHash must be a hexadecimal commit id.")
            .When(x => !string.IsNullOrWhiteSpace(x.Request.CommitHash));
    }
}