// plan: specs/homework.plan.md
import { blankHomework, homeworkTask, messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Submitting homework in the lesson", () => {
    test(
        "[E2E-0901] Student submits homework and it awaits review",
        { tag: ["@e2e", "@homework"] },
        async ({
            createEnrolledHomeworkLesson,
            signedInStudent: _,
            lessonPage,
        }) => {
            const answer =
                "**Жирний** <em>HTML</em> [лінк](https://example.com/a) https://example.com/repo";

            const { courseId, chapterId } =
                await test.step("Create a course with homework and enrol the student", () =>
                    createEnrolledHomeworkLesson());

            await test.step("Open the lesson and the tab `ДЗ`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openHomeworkTab();
                await expect(
                    lessonPage.homeworkText(homeworkTask),
                ).toBeVisible();
                await expect(lessonPage.locators.answerInput).toHaveValue("");
                await expect(
                    lessonPage.locators.submitHomeworkButton,
                ).toBeVisible();
            });

            await test.step("Type `**Жирний** <em>HTML</em> [лінк](https://example.com/a) https://example.com/repo` in the textbox and click `Надіслати роботу`", async () => {
                await lessonPage.submitHomework(answer);
                await expect(
                    lessonPage.homeworkText("Очікує перевірки"),
                ).toBeVisible();
                await expect(lessonPage.homeworkText(answer)).toBeVisible();
                await expect(lessonPage.locators.homeworkLinks).toHaveCount(0);
                await expect(lessonPage.locators.answerInput).toHaveCount(0);
                await expect(
                    lessonPage.locators.submitHomeworkButton,
                ).toHaveCount(0);
            });

            await test.step("Reload the page and open the tab `ДЗ`", async () => {
                await lessonPage.reload();
                await lessonPage.openHomeworkTab();
                await expect(
                    lessonPage.homeworkText("Очікує перевірки"),
                ).toBeVisible();
                await expect(lessonPage.homeworkText(answer)).toBeVisible();
                await expect(lessonPage.locators.answerInput).toHaveCount(0);
                await expect(lessonPage.locators.homeworkButtons).toHaveCount(
                    0,
                );
            });
        },
    );

    test.describe("from an outdated page", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 409",
                        url: /\/api\/courses\/[^/]+\/chapters\/[^/]+\/homework$/,
                        reason: "A second submission of pending work is rejected with 409",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-0902] An outdated page can't replace a pending submission",
            { tag: ["@e2e", "@homework"] },
            async ({
                createEnrolledHomeworkLesson,
                signedInStudent: _,
                lessonPage,
                openNewTab,
            }) => {
                const firstAnswer = "Перша відповідь";
                const staleAnswer = "Відповідь із застарілої сторінки";

                const { courseId, chapterId } =
                    await test.step("Create a course with homework and enrol the student", () =>
                        createEnrolledHomeworkLesson());

                await test.step("Open the lesson and the tab `ДЗ`", async () => {
                    await lessonPage.openById(courseId, chapterId);
                    await lessonPage.openHomeworkTab();
                    await expect(lessonPage.locators.answerInput).toBeVisible();
                });

                await test.step("Open the same lesson in a second tab of the browser, open `ДЗ` there, type `Перша відповідь` and click `Надіслати роботу`", async () => {
                    const secondTab = await openNewTab();
                    await secondTab.lessonPage.openById(courseId, chapterId);
                    await secondTab.lessonPage.openHomeworkTab();
                    await secondTab.lessonPage.submitHomework(firstAnswer);
                    await expect(
                        secondTab.lessonPage.homeworkText("Очікує перевірки"),
                    ).toBeVisible();
                    await expect(
                        secondTab.lessonPage.homeworkText(firstAnswer),
                    ).toBeVisible();
                });

                await test.step("In the first tab, type `Відповідь із застарілої сторінки` and click `Надіслати роботу`", async () => {
                    await lessonPage.attemptSubmitHomework(staleAnswer);
                    await expect(
                        lessonPage.locators.homeworkError,
                    ).toContainText(messages.homeworkPending);
                    await expect(lessonPage.locators.answerInput).toHaveValue(
                        staleAnswer,
                    );
                });

                await test.step("Reload the first tab and open `ДЗ`", async () => {
                    await lessonPage.reload();
                    await lessonPage.openHomeworkTab();
                    await expect(
                        lessonPage.homeworkText("Очікує перевірки"),
                    ).toBeVisible();
                    await expect(
                        lessonPage.homeworkText(firstAnswer),
                    ).toBeVisible();
                    await expect(lessonPage.locators.answerInput).toHaveCount(
                        0,
                    );
                });
            },
        );
    });

    test(
        "[E2E-0903] A chapter with whitespace-only homework has no homework tab",
        { tag: ["@e2e", "@homework"] },
        async ({
            createEnrolledHomeworkLesson,
            signedInStudent: _,
            lessonPage,
        }) => {
            const { courseId, chapterId } =
                await test.step("Create a chapter with whitespace-only homework and enrol the student", () =>
                    createEnrolledHomeworkLesson(blankHomework));

            await test.step("Open the lesson", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(lessonPage.locators.notesTab).toBeVisible();
                await expect(lessonPage.locators.notesTab).toHaveAttribute(
                    "aria-selected",
                    "true",
                );
                await expect(lessonPage.locators.homeworkTab).toHaveCount(0);
                await expect(lessonPage.locators.answerInput).toHaveCount(0);
                await expect(
                    lessonPage.locators.submitHomeworkButton,
                ).toHaveCount(0);
            });
        },
    );
});
