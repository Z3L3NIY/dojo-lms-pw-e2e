// plan: specs/interface.plan.md
import { demoCourse, seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("Header links of the admin", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-1965] Admin opens course management by the header",
        { tag: ["@e2e", "@interface"] },
        async ({ coursePage, adminCoursesPage, page }) => {
            await test.step("Open the course page", async () => {
                await coursePage.openById(demoCourse.id);
                await expect(coursePage.locators.courseTitle).toHaveText(
                    demoCourse.title,
                );
            });

            await test.step("Click the header link `Керування курсами`", async () => {
                await coursePage.header.goToManageCourses();
                await expect(page).toHaveURL("/admin/courses");
                await expect(adminCoursesPage.locators.heading).toBeVisible();
            });
        },
    );
});
