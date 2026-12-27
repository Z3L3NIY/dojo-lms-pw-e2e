// plan: specs/interface.plan.md
import { seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("The admin's start address", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-1969] `/admin` opens course management for the admin",
        { tag: ["@e2e", "@interface"] },
        async ({ adminCoursesPage, page }) => {
            await test.step("Open `/admin`", async () => {
                await adminCoursesPage.openAdminRoot();
                await expect(page).toHaveURL("/admin/courses");
                await expect(adminCoursesPage.locators.heading).toBeVisible();
            });
        },
    );
});
