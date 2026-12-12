using Jellyfin.Plugin.Amberfin;
using Microsoft.AspNetCore.Http;
using Xunit;

namespace Jellyfin.Plugin.Amberfin.Tests;

public class IndexInjectionTests
{
    private const string Page = "<!doctype html><html><head><title>Jellyfin</title></head><body></body></html>";

    [Fact]
    public void Inject_AddsTagsBeforeHeadEnd()
    {
        var result = IndexInjectionMiddleware.Inject(Page, "abc");
        Assert.Contains("../Amberfin/amberfin.css?v=abc", result);
        Assert.Contains("../Amberfin/amberfin.js?v=abc", result);
        Assert.True(result.IndexOf("amberfin.js", System.StringComparison.Ordinal) < result.IndexOf("</head>", System.StringComparison.Ordinal));
    }

    [Fact]
    public void Inject_IsIdempotent()
    {
        var once = IndexInjectionMiddleware.Inject(Page, "abc");
        Assert.Same(once, IndexInjectionMiddleware.Inject(once, "abc"));
    }

    [Fact]
    public void Inject_LeavesPagesWithoutHeadUntouched()
    {
        const string fragment = "<div>no head here</div>";
        Assert.Same(fragment, IndexInjectionMiddleware.Inject(fragment, "abc"));
    }

    [Theory]
    [InlineData("GET", "/web/", true)]
    [InlineData("GET", "/web/index.html", true)]
    [InlineData("GET", "/jellyfin/web/", true)]
    [InlineData("GET", "/jellyfin/web/index.html", true)]
    [InlineData("HEAD", "/web/", false)]
    [InlineData("POST", "/web/", false)]
    [InlineData("GET", "/web/main.jellyfin.bundle.js", false)]
    [InlineData("GET", "/Items", false)]
    public void IsIndexRequest_MatchesOnlyTheIndexPage(string method, string path, bool expected)
    {
        var context = new DefaultHttpContext();
        context.Request.Method = method;
        context.Request.Path = path;
        Assert.Equal(expected, IndexInjectionMiddleware.IsIndexRequest(context.Request));
    }
}
