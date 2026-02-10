using Microsoft.AspNetCore.Identity;

namespace YaoTransport.Api.Data.Seed;

public static class IdentitySeed
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        var roleManager = services.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        var userManager = services.GetRequiredService<UserManager<IdentityUser<Guid>>>();

        const string adminRole = "Admin";
        const string adminEmail = "admin@yaotransport.com";
        const string adminPassword = "Admin@12345";

        // Role
        if (!await roleManager.RoleExistsAsync(adminRole))
        {
            await roleManager.CreateAsync(new IdentityRole<Guid>(adminRole));
        }

        // User
        var user = await userManager.FindByEmailAsync(adminEmail);
        if (user is null)
        {
            user = new IdentityUser<Guid>
            {
                UserName = adminEmail,
                Email = adminEmail,
                EmailConfirmed = true
            };

            var created = await userManager.CreateAsync(user, adminPassword);
            if (!created.Succeeded)
                throw new Exception(string.Join(" | ", created.Errors.Select(e => e.Description)));

            await userManager.AddToRoleAsync(user, adminRole);
        }
    }
}
