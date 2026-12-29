using FluentValidation;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Reviq.API.Middleware;

namespace Reviq.Integration.Tests.Middleware;

public class ErrorHandlingMiddlewareTests
{
    [Fact]
    public async Task ValidationException_Returns400WithReason()
    {
        var (status, body) = await InvokeAsync(new ValidationException("Code is required."));

        Assert.Equal(400, status);
        Assert.Contains("Code is required.", body);
    }

    [Fact]
    public async Task OtherException_Returns500WithoutInternalDetails()
    {
        var (status, body) = await InvokeAsync(new InvalidOperationException("secret detail"));

        Assert.Equal(500, status);
        Assert.DoesNotContain("secret detail", body);
    }

    private static async Task<(int Status, string Body)> InvokeAsync(Exception exception)
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        var middleware = new ErrorHandlingMiddleware(_ => throw exception, NullLogger<ErrorHandlingMiddleware>.Instance);

        await middleware.InvokeAsync(context);

        context.Response.Body.Position = 0;
        return (context.Response.StatusCode, await new StreamReader(context.Response.Body).ReadToEndAsync());
    }
}
