// plan: specs/admin-courses.plan.md
import { seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("A new course's admin page", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-0509] The admin page of a course without content shows empty blocks and their forms",
        { tag: ["@e2e", "@admin-courses"] },
        async ({ createCustomCourse, adminCoursePage }) => {
            const { courseId, title } =
                await test.step("Create a draft course", () =>
                    createCustomCourse({ published: false }));

            const { locators, newChapterForm } = adminCoursePage;

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(locators.heading).toHaveText(title);

                await expect(locators.chaptersSection).toBeVisible();
                await expect(locators.chapterItems).toHaveCount(0);
                await expect(locators.newChapterSummary).toBeVisible();
                await expect(newChapterForm.locators.titleInput).toBeHidden();

                await expect(locators.materialsSection).toBeVisible();
                await expect(locators.fileItems).toHaveCount(0);
                await expect(locators.deleteFileButtons).toHaveCount(0);
                await expect(locators.fileInput).toBeVisible();
                await expect(locators.addFileButton).toBeVisible();

                await expect(locators.noHomeworkMessage).toBeVisible();

                await expect(locators.participantsHeading).toHaveText(
                    "Учасники (0)",
                );
                await expect(locators.studentEmailInput).toBeVisible();
                await expect(locators.addStudentButton).toBeVisible();
                await expect(locators.revokeAccessButtons).toHaveCount(0);

                await expect(locators.viewCourseLink).toHaveCount(0);
                await expect(locators.alerts).toHaveCount(0);
            });
        },
    );
});
