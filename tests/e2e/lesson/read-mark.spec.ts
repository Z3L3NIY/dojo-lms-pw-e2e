// plan: specs/lesson.plan.md
import { expect, test } from "@fixtures";

test.describe("Read mark", () => {
    test(
        "[E2E-1206] Student marks a chapter as read and undoes it, and both survive a reload",
        { tag: ["@e2e", "@lesson"] },
        async ({ createEnrolledCourse, signedInStudent: _, lessonPage }) => {
            const {
                courseId,
                chapters: [first],
            } =
                await test.step("Create a course with two chapters and enrol the student", () =>
                    createEnrolledCourse(
                        { title: "Перший" },
                        { title: "Другий" },
                    ));

            await test.step("Open the lesson of `Перший`", async () => {
                await lessonPage.openById(courseId, first.chapterId);
                await expect(
                    lessonPage.locators.markAsReadButton,
                ).toBeVisible();
                await expect(lessonPage.locators.readMark).toBeHidden();
            });

            await test.step("Click `Позначити як прочитане`", async () => {
                await lessonPage.markAsRead();
                await expect(lessonPage.locators.undoReadButton).toBeVisible();
                await expect(lessonPage.locators.readMark).toBeVisible();
                await expect(lessonPage.locators.markAsReadButton).toBeHidden();
            });

            await test.step("Reload the page", async () => {
                await lessonPage.reload();
                await expect(lessonPage.locators.undoReadButton).toBeVisible();
                await expect(lessonPage.locators.readMark).toBeVisible();
            });

            await test.step("Click `Наступний розділ →`", async () => {
                await lessonPage.goToNextChapter();
                await expect(lessonPage.locators.heading).toHaveText("Другий");
                await expect(
                    lessonPage.locators.markAsReadButton,
                ).toBeVisible();
                await expect(lessonPage.locators.readMark).toBeHidden();
            });

            await test.step("Click `← Попередній розділ`", async () => {
                await lessonPage.goToPreviousChapter();
                await expect(lessonPage.locators.heading).toHaveText("Перший");
                await expect(lessonPage.locators.readMark).toBeVisible();
            });

            await test.step("Click `Скасувати позначку прочитання`", async () => {
                await lessonPage.undoReadMark();
                await expect(
                    lessonPage.locators.markAsReadButton,
                ).toBeVisible();
                await expect(lessonPage.locators.readMark).toBeHidden();
            });

            await test.step("Reload the page", async () => {
                await lessonPage.reload();
                await expect(
                    lessonPage.locators.markAsReadButton,
                ).toBeVisible();
                await expect(lessonPage.locators.readMark).toBeHidden();
            });
        },
    );
});
