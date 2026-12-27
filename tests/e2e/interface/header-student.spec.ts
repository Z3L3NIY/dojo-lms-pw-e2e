// plan: specs/interface.plan.md
import { demoCourse } from "@data";
import { expect, test } from "@fixtures";

test.describe("Header links of a student", () => {
    test(
        "[E2E-1962] Student opens the dashboard by the header",
        { tag: ["@e2e", "@interface"] },
        async ({ signedInStudent: _, coursePage, dashboardPage, page }) => {
            await test.step("Open the course page", async () => {
                await coursePage.openById(demoCourse.id);
                await expect(coursePage.locators.courseTitle).toHaveText(
                    demoCourse.title,
                );
            });

            await test.step("Click the header link `Моє навчання`", async () => {
                await coursePage.header.goToDashboard();
                await expect(page).toHaveURL("/dashboard");
                await expect(dashboardPage.locators.heading).toBeVisible();
            });
        },
    );
});
