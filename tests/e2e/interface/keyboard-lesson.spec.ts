// plan: specs/interface.plan.md
import { yesNoQuiz } from "@data";
import { expect, test } from "@fixtures";

// Only the keyboard is used: no clicks and no `check`
test.describe("Studying with the keyboard", () => {
    test(
        "[E2E-1934] Student moves through a lesson and answers a quiz with the keyboard only",
        { tag: ["@e2e", "@interface"] },
        async ({
            createEnrolledCourse,
            signedInStudent: _,
            dashboardPage,
            lessonPage,
        }) => {
            const first = "Перший розділ";
            const second = "Другий розділ";

            const { title } =
                await test.step("Create a course with two chapters and enrol the student", () =>
                    createEnrolledCourse(
                        {
                            title: first,
                            exercises: [{ ...yesNoQuiz, answer: 1 }],
                        },
                        { title: second },
                    ));

            const { notesTab, exercisesTab, markAsReadButton } =
                lessonPage.locators;
            const quiz = lessonPage.exerciseCard(yesNoQuiz.title);

            await test.step("Open the dashboard, press Tab until `Продовжити →` has the focus, and press Enter", async () => {
                await dashboardPage.open();
                await dashboardPage.pressTabUntil(
                    dashboardPage.courseCard(title).locators.continueLink,
                );
                await dashboardPage.pressKey("Enter");
                await expect(lessonPage.chapterHeading(first)).toBeVisible();
            });

            await test.step("Press Tab until `Позначити як прочитане` has the focus, and press Enter", async () => {
                await lessonPage.pressTabUntil(markAsReadButton);
                await lessonPage.pressKey("Enter");
                await expect(lessonPage.locators.readMark).toBeVisible();
            });

            await test.step("Press Tab until `Наступний розділ →` has the focus, and press Enter", async () => {
                await lessonPage.pressTabUntil(
                    lessonPage.locators.nextChapterLink,
                );
                await lessonPage.pressKey("Enter");
                await expect(lessonPage.chapterHeading(second)).toBeVisible();
            });

            await test.step("Press Tab until `1. Перший розділ` in the chapter list has the focus, and press Enter", async () => {
                await lessonPage.pressTabUntil(
                    lessonPage.chapterLink(`1. ${first}`),
                );
                await lessonPage.pressKey("Enter");
                await expect(lessonPage.chapterHeading(first)).toBeVisible();
            });

            await test.step("Press Tab until the tab `Конспект` has the focus, press End and then Enter", async () => {
                await lessonPage.pressTabUntil(notesTab);
                await lessonPage.pressKey("End");
                await lessonPage.pressKey("Enter");
                await expect(exercisesTab).toHaveAttribute(
                    "aria-selected",
                    "true",
                );
            });

            await test.step("Press Tab until the radio `Так` has the focus, and press ArrowDown", async () => {
                await lessonPage.pressTabUntil(quiz.option("Так"));
                await lessonPage.pressKey("ArrowDown");
                await expect(quiz.option("Ні")).toBeChecked();
            });

            await test.step("Press Tab until `Перевірити відповідь` has the focus, and press Enter", async () => {
                await lessonPage.pressTabUntil(quiz.locators.submitButton);
                await lessonPage.pressKey("Enter");
                await expect(quiz.locators.status).toHaveText("✓ Правильно!");
            });
        },
    );
});
