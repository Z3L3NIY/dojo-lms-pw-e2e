// plan: specs/files.plan.md
import { messages, seededUsers, textFile } from "@data";
import { expect, test } from "@fixtures";

test.describe("Deleting a file on the admin course page", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-1508] Admin deletes a file after the confirm, and it leaves the lesson",
        { tag: ["@e2e", "@files"] },
        async ({
            createEnrolledFileLesson,
            registeredStudent,
            openBrowserAs,
            adminCoursePage,
        }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with two files and an enrolled student", () =>
                    createEnrolledFileLesson(
                        textFile("old.txt"),
                        textFile("kept.txt"),
                    ));

            const { lessonPage } = await openBrowserAs(registeredStudent);

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(adminCoursePage.fileLink("old.txt")).toBeVisible();
                await expect(
                    adminCoursePage.fileLink("kept.txt"),
                ).toBeVisible();
            });

            await test.step("As the student, open `/learn/<courseId>/<chapterId>`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(
                    lessonPage.courseFileLink("old.txt"),
                ).toBeVisible();
                await expect(
                    lessonPage.courseFileLink("kept.txt"),
                ).toBeVisible();
            });

            await test.step("As the admin, click `Видалити файл` in the list item of `old.txt` and accept the confirm", async () => {
                const confirmText =
                    await adminCoursePage.deleteFileAndGetConfirmText(
                        courseId,
                        "old.txt",
                    );
                expect(confirmText).toBe(messages.deleteFileConfirm("old.txt"));
                await expect(adminCoursePage.fileLink("old.txt")).toBeHidden();
                await expect(
                    adminCoursePage.fileLink("kept.txt"),
                ).toBeVisible();
            });

            await test.step("Reload the admin page", async () => {
                await adminCoursePage.reload();
                await expect(adminCoursePage.locators.fileItems).toHaveCount(1);
                await expect(
                    adminCoursePage.fileLink("kept.txt"),
                ).toBeVisible();
            });

            await test.step("As the student, reload the lesson", async () => {
                await lessonPage.reload();
                await expect(
                    lessonPage.courseFileLink("kept.txt"),
                ).toBeVisible();
                await expect(lessonPage.courseFileLink("old.txt")).toBeHidden();
            });
        },
    );
});
