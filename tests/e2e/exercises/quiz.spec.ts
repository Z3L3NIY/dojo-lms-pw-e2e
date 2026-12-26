// plan: specs/exercises.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";
import { quizExercise } from "./exercises.data";

test.describe("Solving a quiz", () => {
    test(
        "[E2E-0801] Student answers a quiz wrong, tries again and passes",
        { tag: ["@e2e", "@exercises"] },
        async ({ createEnrolledLesson, signedInStudent: _, lessonPage }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with a quiz and enrol the student", () =>
                    createEnrolledLesson(quizExercise));

            const quiz = lessonPage.exerciseCard("Квіз");

            await test.step("Open the lesson and the tab `Вправи`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await expect(quiz.locators.answerGroup).toBeVisible();
                await expect(quiz.locators.options).toHaveCount(3);
                await expect(quiz.locators.checkedOptions).toHaveCount(0);
                await expect(quiz.locators.submitButton).toHaveText(
                    "Перевірити відповідь",
                );
                await expect(quiz.locators.submitButton).toBeDisabled();
                await expect(quiz.locators.passedMark).toBeHidden();
            });

            await test.step("Choose `Варіант А` and click `Перевірити відповідь`", async () => {
                await quiz.chooseOption("Варіант А");
                await quiz.checkAnswer();
                await expect(quiz.locators.status).toHaveText(
                    messages.wrongAnswer,
                );
                await expect(quiz.locators.passedMark).toBeHidden();
            });

            await test.step("Choose `Варіант В` and click `Перевірити відповідь`", async () => {
                await quiz.chooseOption("Варіант В");
                await quiz.checkAnswer();
                await expect(quiz.locators.status).toHaveText(
                    messages.wrongAnswer,
                );
            });

            await test.step("Choose `Варіант Б` and click `Перевірити відповідь`", async () => {
                await quiz.chooseOption("Варіант Б");
                await quiz.checkAnswer();
                await expect(quiz.locators.status).toHaveText("✓ Правильно!");
                await expect(quiz.locators.passedMark).toBeVisible();
            });
        },
    );

    test(
        "[E2E-0802] Passed quiz stays passed after a wrong answer and a reload",
        { tag: ["@e2e", "@exercises"] },
        async ({ createEnrolledLesson, signedInStudent: _, lessonPage }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with a quiz and enrol the student", () =>
                    createEnrolledLesson(quizExercise));

            const quiz = lessonPage.exerciseCard("Квіз");

            await test.step("Open the lesson and the tab `Вправи`, choose `Варіант Б` and click `Перевірити відповідь`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await quiz.chooseOption("Варіант Б");
                await quiz.checkAnswer();
                await expect(quiz.locators.status).toHaveText("✓ Правильно!");
                await expect(quiz.locators.passedMark).toBeVisible();
            });

            await test.step("Choose `Варіант А` and click `Перевірити відповідь`", async () => {
                await quiz.chooseOption("Варіант А");
                await quiz.checkAnswer();
                await expect(quiz.locators.status).toHaveText(
                    messages.wrongAnswer,
                );
                await expect(quiz.locators.passedMark).toBeVisible();
            });

            await test.step("Reload and open the tab `Вправи`", async () => {
                await lessonPage.reload();
                await lessonPage.openExercisesTab();
                await expect(quiz.locators.passedMark).toBeVisible();
                await expect(quiz.option("Варіант А")).toBeChecked();
                await expect(quiz.locators.status).toHaveCount(0);
            });
        },
    );
});
