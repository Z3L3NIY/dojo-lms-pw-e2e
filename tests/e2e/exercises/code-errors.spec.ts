// plan: specs/exercises.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";
import { quizExercise, sumExercise } from "./exercises.data";

const zeroSum = "function solve(a, b) { return 0; }";
const zeroSumStatus = "✗ Тест 1: очікується 5, отримано 0";
const endlessLoop = "while (true) {}";

test.describe("Code that can't be run", () => {
    test(
        "[E2E-0809] Infinite loop is stopped and the page keeps working",
        { tag: ["@e2e", "@exercises"] },
        async ({ createEnrolledLesson, signedInStudent: _, lessonPage }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with `Сума` and a quiz and enrol the student", () =>
                    createEnrolledLesson(sumExercise, {
                        ...quizExercise,
                        options: ["Варіант А", "Варіант Б"],
                    }));

            const sum = lessonPage.exerciseCard("Сума");
            const quiz = lessonPage.exerciseCard("Квіз");

            await test.step("Open the lesson and the tab `Вправи`, replace the code of `Сума` with `function solve(a, b) { return 0; }` and click `Запустити тести`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await sum.enterCode(zeroSum);
                await sum.runTests();
                await expect(sum.locators.status).toHaveText(zeroSumStatus);
            });

            await test.step("Replace the code with `while (true) {}` and click `Запустити тести`", async () => {
                await sum.enterCode(endlessLoop);
                await sum.clickRunTests();
                await expect(sum.locators.submitButton).toHaveText(
                    "Перевіряємо…",
                );
                await expect(sum.locators.submitButton).toBeDisabled();
            });

            await test.step("While it runs, choose `Варіант Б` in the card `Квіз` and click `Перевірити відповідь`", async () => {
                await quiz.chooseOption("Варіант Б");
                await quiz.checkAnswer();
                await expect(quiz.locators.status).toHaveText("✓ Правильно!");
            });

            await test.step("Wait for the run to end", async () => {
                // The app stops the code after 5 s, the default `expect` timeout
                await expect(sum.locators.errorMessage).toHaveText(
                    messages.runTimeLimit,
                    { timeout: 10_000 },
                );
                await expect(sum.locators.submitButton).toHaveText(
                    "Запустити тести",
                );
                await expect(sum.locators.submitButton).toBeEnabled();
                await expect(sum.locators.codeInput).toHaveValue(endlessLoop);
            });

            await test.step("Reload and open the tab `Вправи`", async () => {
                await lessonPage.reload();
                await lessonPage.openExercisesTab();
                await expect(sum.locators.codeInput).toHaveValue(zeroSum);
                await expect(sum.locators.passedMark).toBeHidden();
            });

            await test.step("Replace the code with `function solve(a, b) { return a + b; }` and click `Запустити тести`", async () => {
                await sum.enterCode("function solve(a, b) { return a + b; }");
                await sum.runTests();
                await expect(sum.locators.status).toHaveText("✓ Тест 1");
                await expect(sum.locators.passedMark).toBeVisible();
            });
        },
    );

    const brokenCodeCases = [
        {
            testId: "E2E-0810",
            title: "Syntax error is shown",
            code: "function solve( {",
            // The browser's own text
            alertText: "Unexpected token",
        },
        {
            testId: "E2E-0811",
            title: "Code without solve is reported",
            code: "const x = 1;",
            alertText: messages.declareSolve,
        },
        {
            testId: "E2E-0812",
            title: "Thrown error's message is shown",
            code: 'function solve() { throw new Error("boom"); }',
            alertText: "boom",
        },
    ];

    for (const row of brokenCodeCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@exercises"] },
            async ({
                createEnrolledLesson,
                signedInStudent: _,
                lessonPage,
            }) => {
                const { courseId, chapterId } =
                    await test.step("Create a course with `Сума` and enrol the student", () =>
                        createEnrolledLesson(sumExercise));

                const sum = lessonPage.exerciseCard("Сума");

                await test.step("Open the lesson and the tab `Вправи`, replace the code with `function solve(a, b) { return 0; }` and click `Запустити тести`", async () => {
                    await lessonPage.openById(courseId, chapterId);
                    await lessonPage.openExercisesTab();
                    await sum.enterCode(zeroSum);
                    await sum.runTests();
                    await expect(sum.locators.status).toHaveText(zeroSumStatus);
                });

                await test.step("Replace the code with the one from the table and click `Запустити тести`", async () => {
                    await sum.enterCode(row.code);
                    await sum.clickRunTests();
                    await expect(sum.locators.errorMessage).toContainText(
                        row.alertText,
                    );
                    await expect(sum.locators.status).toHaveCount(0);
                    await expect(sum.locators.codeInput).toHaveValue(row.code);
                    await expect(sum.locators.submitButton).toHaveText(
                        "Запустити тести",
                    );
                    await expect(sum.locators.submitButton).toBeEnabled();
                });

                await test.step("Reload and open the tab `Вправи`", async () => {
                    await lessonPage.reload();
                    await lessonPage.openExercisesTab();
                    await expect(sum.locators.codeInput).toHaveValue(zeroSum);
                    await expect(sum.locators.passedMark).toBeHidden();
                });
            },
        );
    }
});
