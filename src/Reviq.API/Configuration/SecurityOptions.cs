namespace Reviq.API.Configuration;

public sealed class SecurityOptions
{
    public const string Section = "Security";

    // Empty disables the API key check.
    public string ApiKey { get; init; } = "";
}
