// plan: specs/access-control.plan.md
import { seededUsers } from "@data";
import { expect, test } from "@fixtures";
import { chapterTitle, createCourseWithChapter } from "./access-control.data";

test.describe("Admin opens any lesson", () => {
    test.use({ signedInAs: seededUsers.admin });

    const lessonCases = [
        {
            testId: "E2E-0714",
            title: "Admin opens a published lesson without enrolling",
            publishedCourse: true,
            publishedChapter: true,
        },
        {
            testId: "E2E-0715",
            title: "Admin opens a draft chapter",
            publishedCourse: true,
            publishedChapter: false,
        },
        {
            testId: "E2E-0716",
            title: "Admin opens a lesson of a draft course",
            publishedCourse: false,
            publishedChapter: true,
        },
    ];

    for (const row of lessonCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@access-control"] },
            async ({ adminApi, cleanup, lessonPage, page }) => {
                const { courseId, chapterId } =
                    await test.step("Create a course with a chapter", () =>
                        createCourseWithChapter(adminApi, cleanup, row));

                await test.step("Open the lesson", async () => {
                    await lessonPage.openById(courseId, chapterId);
                    await expect(page).toHaveURL(
                        `/learn/${courseId}/${chapterId}`,
                    );
                    await expect(lessonPage.locators.heading).toHaveText(
                        chapterTitle,
                    );
                });
            },
        );
    }
});
