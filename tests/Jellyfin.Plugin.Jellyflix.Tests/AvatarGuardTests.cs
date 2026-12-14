using Jellyfin.Plugin.Jellyflix;
using Microsoft.AspNetCore.Http;
using Xunit;

namespace Jellyfin.Plugin.Jellyflix.Tests;

public class AvatarGuardTests
{
    [Theory]
    [InlineData("POST", "/UserImage", true)]
    [InlineData("DELETE", "/UserImage", true)]
    [InlineData("POST", "/jellyfin/UserImage", true)]
    [InlineData("POST", "/Users/abc/Images/Primary", true)]
    [InlineData("DELETE", "/Users/abc/Images/Primary/0", true)]
    [InlineData("GET", "/UserImage", false)]
    [InlineData("GET", "/Users/abc/Images/Primary", false)]
    [InlineData("POST", "/Items/abc/Images/Primary", false)]
    [InlineData("POST", "/Users/abc/Policy", false)]
    public void IsAvatarWrite_MatchesOnlyProfilePictureWrites(string method, string path, bool expected)
    {
        var ctx = new DefaultHttpContext();
        ctx.Request.Method = method;
        ctx.Request.Path = path;
        Assert.Equal(expected, AvatarGuardMiddleware.IsAvatarWrite(ctx.Request));
    }
}

public class LegacyConfigurationTests
{
    [Fact]
    public void Migrate_CopiesAmberfinSettingsOnce()
    {
        var dir = System.IO.Directory.CreateTempSubdirectory("jflix").FullName;
        try
        {
            var legacy = System.IO.Path.Combine(dir, "Jellyfin.Plugin.Amberfin.xml");
            var current = System.IO.Path.Combine(dir, "Jellyfin.Plugin.Jellyflix.xml");
            System.IO.File.WriteAllText(legacy, "<old/>");
            Assert.True(Plugin.MigrateLegacyConfiguration(dir));
            Assert.Equal("<old/>", System.IO.File.ReadAllText(current));
            System.IO.File.WriteAllText(current, "<new/>");
            Assert.False(Plugin.MigrateLegacyConfiguration(dir));
            Assert.Equal("<new/>", System.IO.File.ReadAllText(current));
        }
        finally
        {
            System.IO.Directory.Delete(dir, true);
        }
    }

    [Fact]
    public void Migrate_NoLegacyFile_DoesNothing()
    {
        var dir = System.IO.Directory.CreateTempSubdirectory("jflix").FullName;
        try
        {
            Assert.False(Plugin.MigrateLegacyConfiguration(dir));
        }
        finally
        {
            System.IO.Directory.Delete(dir, true);
        }
    }
}
