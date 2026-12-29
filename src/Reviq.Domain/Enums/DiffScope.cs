namespace Reviq.Domain.Enums;

public enum DiffScope
{
    LastCommit = 0,
    /// <summary>Falls back to <see cref="LastCommit"/> when the branch does not exist on origin.</summary>
    SinceLastPush = 1,
    /// <summary>Staged, unstaged and untracked files.</summary>
    Uncommitted = 2,
    AllFiles = 3
}
