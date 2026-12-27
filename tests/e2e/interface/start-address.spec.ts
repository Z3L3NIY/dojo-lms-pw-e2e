// plan: specs/interface.plan.md
import { expect, test } from "@fixtures";

test.describe("The start address", () => {
    test(
        "[E2E-1961] The start address opens the catalog",
        { tag: ["@e2e", "@interface"] },
        async ({ coursesPage, page }) => {
            await test.step("Open `/`", async () => {
                await coursesPage.openSiteRoot();
                await expect(page).toHaveURL("/courses");
                await expect(coursesPage.locators.heading).toBeVisible();
            });
        },
    );
});
