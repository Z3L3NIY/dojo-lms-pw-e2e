// plan: specs/admin-chapters.plan.md
import { messages, seededUsers } from "@data";
import { expect, test } from "@fixtures";
import { filledChapter } from "./admin-chapters.data";

const rejected400 = {
    message: "status of 400",
    url: /\/api\/courses\/[^/]+\/chapters\/[^/]+$/,
    reason: "Invalid chapter input is rejected with 400",
};

test.describe("Changing a chapter", () => {
    test.use({ signedInAs: seededUsers.admin });

    test.describe("Unpublishing", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 404",
                        url: /\/learn\/[^/]+\/[^/]+$/,
                        reason: "A draft chapter has no lesson for a student",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-1303] Admin changes a chapter, clears its video and homework, and unpublishes it",
            { tag: ["@e2e", "@admin-chapters"] },
            async ({
                createEnrolledCourse,
                registeredStudent,
                openBrowserAs,
                adminChapterPage,
            }) => {
                const { chapterForm } = adminChapterPage;
                const title = "Оновлений розділ";

                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a course with a filled chapter and enrol a student", () =>
                        createEnrolledCourse(filledChapter));

                const { lessonPage } = await openBrowserAs(registeredStudent);

                await test.step("Open the admin chapter page", async () => {
                    await adminChapterPage.openById(courseId, chapterId);
                    await expect(chapterForm.locators.titleInput).toHaveValue(
                        filledChapter.title,
                    );
                    await expect(chapterForm.locators.notesInput).toHaveValue(
                        filledChapter.notes,
                    );
                    await expect(chapterForm.locators.videoInput).toHaveValue(
                        filledChapter.video_url,
                    );
                    await expect(
                        chapterForm.locators.homeworkInput,
                    ).toHaveValue(filledChapter.homework);
                    await expect(
                        chapterForm.locators.publishedCheckbox,
                    ).toBeChecked();
                });

                await test.step("Change the title and the notes, empty the video link and the homework, and click `Зберегти розділ`", async () => {
                    await chapterForm.fill({
                        title,
                        notes: "Новий конспект",
                        video_url: "",
                        homework: "",
                    });
                    await chapterForm.save();
                    await expect(chapterForm.locators.savedStatus).toHaveText(
                        "Збережено",
                    );
                    await expect(adminChapterPage.locators.heading).toHaveText(
                        title,
                    );
                });

                await test.step("As the student, open `/learn/<courseId>/<chapterId>`", async () => {
                    await lessonPage.openById(courseId, chapterId);
                    await expect(lessonPage.locators.heading).toHaveText(title);
                    await expect(lessonPage.locators.tabs).toHaveText([
                        "Конспект",
                    ]);
                    await expect(
                        lessonPage.noteText("Новий конспект"),
                    ).toBeVisible();
                });

                await test.step("Untick `Опубліковано` and click `Зберегти розділ`", async () => {
                    await chapterForm.fill({ published: false });
                    await chapterForm.save();
                    await expect(chapterForm.locators.savedStatus).toHaveText(
                        "Збережено",
                    );
                });

                await test.step("As the student, reload the lesson", async () => {
                    await lessonPage.reload();
                    await expect(lessonPage.locators.heading).toHaveText(
                        messages.pageNotFound,
                    );
                });
            },
        );
    });

    test.describe("Rejected input", () => {
        test.use({
            ignoredConsoleErrors: [[rejected400], { scope: "test" }],
        });

        test(
            "[E2E-1304] A video link that the server rejects keeps the form filled and saves nothing",
            { tag: ["@e2e", "@admin-chapters"] },
            async ({ createCourse, adminChapterPage }) => {
                const { chapterForm } = adminChapterPage;
                const notes = "Нотатки після відмови";
                const link = "javascript:alert(1)";

                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a course with a filled chapter", () =>
                        createCourse(filledChapter));

                await test.step("Open the admin chapter page", async () => {
                    await adminChapterPage.openById(courseId, chapterId);
                    await expect(chapterForm.locators.saveButton).toBeVisible();
                    await expect(chapterForm.locators.errorMessage).toHaveCount(
                        0,
                    );
                });

                await test.step("Fill the notes and the video link, and click `Зберегти розділ`", async () => {
                    await chapterForm.fill({ notes, video_url: link });
                    await chapterForm.save();
                    await expect(chapterForm.locators.errorMessage).toHaveText(
                        messages.linkRequired,
                    );
                    await expect(chapterForm.locators.notesInput).toHaveValue(
                        notes,
                    );
                    await expect(chapterForm.locators.videoInput).toHaveValue(
                        link,
                    );
                    await expect(chapterForm.locators.saveButton).toBeEnabled();
                });

                await test.step("Reload the page", async () => {
                    await adminChapterPage.reload();
                    await expect(chapterForm.locators.notesInput).toHaveValue(
                        filledChapter.notes,
                    );
                    await expect(chapterForm.locators.videoInput).toHaveValue(
                        filledChapter.video_url,
                    );
                });
            },
        );

        const overLimitCases = [
            {
                testId: "E2E-1320",
                title: "Chapter title over 180 characters shows an error",
                field: "titleInput",
                oldValue: filledChapter.title,
                change: { title: "a".repeat(181) },
                error: messages.titleTooLong,
            },
            {
                testId: "E2E-1321",
                title: "Chapter notes over 60000 characters show an error",
                field: "notesInput",
                oldValue: filledChapter.notes,
                change: { notes: "a".repeat(60001) },
                error: messages.notesTooLong,
            },
            {
                testId: "E2E-1322",
                title: "Chapter homework over 10000 characters shows an error",
                field: "homeworkInput",
                oldValue: filledChapter.homework,
                change: { homework: "a".repeat(10001) },
                error: messages.homeworkTooLong,
            },
        ] as const;

        for (const row of overLimitCases) {
            // B7 in known-issues.md: the form cuts longer input without a message
            test.fail(
                `[${row.testId}] ${row.title}`,
                { tag: ["@e2e", "@admin-chapters"] },
                async ({ createCourse, adminChapterPage }) => {
                    const { chapterForm } = adminChapterPage;
                    const input = chapterForm.locators[row.field];

                    const {
                        courseId,
                        chapters: [{ chapterId }],
                    } =
                        await test.step("Create a course with a filled chapter", () =>
                            createCourse(filledChapter));

                    await test.step("Open the admin chapter page", async () => {
                        await adminChapterPage.openById(courseId, chapterId);
                        await expect(input).toHaveValue(row.oldValue);
                    });

                    await test.step("Fill the field with the new value and click `Зберегти розділ`", async () => {
                        await chapterForm.fill(row.change);
                        await chapterForm.save();
                        await expect(
                            chapterForm.locators.errorMessage,
                        ).toHaveText(row.error);
                    });

                    await test.step("Reload the page", async () => {
                        await adminChapterPage.reload();
                        await expect(input).toHaveValue(row.oldValue);
                    });
                },
            );
        }
    });
});
