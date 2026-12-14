using Jellyfin.Plugin.Jellyflix;
using Microsoft.AspNetCore.Http;
using Xunit;

namespace Jellyfin.Plugin.Jellyflix.Tests;

public class IndexInjectionTests
{
    private const string Page = "<!doctype html><html><head><title>Jellyfin</title></head><body></body></html>";

    [Fact]
    public void Inject_AddsTagsBeforeHeadEnd()
    {
        var result = IndexInjectionMiddleware.Inject(Page, "abc");
        Assert.Contains("../Jellyflix/jellyflix.css?v=abc", result);
        Assert.Contains("../Jellyflix/jellyflix.js?v=abc", result);
        Assert.True(result.IndexOf("jellyflix.js", System.StringComparison.Ordinal) < result.IndexOf("</head>", System.StringComparison.Ordinal));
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

    [Fact]
    public void Inject_KeepsTheRestOfThePage()
    {
        var result = IndexInjectionMiddleware.Inject(Page, "abc");
        Assert.StartsWith("<!doctype html><html><head><title>Jellyfin</title>", result, System.StringComparison.Ordinal);
        Assert.EndsWith("</head><body></body></html>", result, System.StringComparison.Ordinal);
    }

    [Fact]
    public void Inject_UsesTheVersionForCacheBusting()
    {
        Assert.NotEqual(IndexInjectionMiddleware.Inject(Page, "a1"), IndexInjectionMiddleware.Inject(Page, "b2"));
    }
}
