// plan: specs/exercises.plan.md
import { expect, test } from "@fixtures";
import { comparisonExercise, fullSumExercise } from "./exercises.data";

const correctSum = "function solve(a, b) { return a + b; }";
const wrongSum = "function solve(a, b) { return a - b; }";
const allTestsPassed = "✓ Тест 1\n✓ Тест 2\n✓ Тест 3";

test.describe("Code results", () => {
    test(
        "[E2E-0803] Correct solution passes all tests and is kept after a reload",
        { tag: ["@e2e", "@exercises"] },
        async ({ createEnrolledLesson, signedInStudent: _, lessonPage }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with `Сума` and enrol the student", () =>
                    createEnrolledLesson(fullSumExercise));

            const sum = lessonPage.exerciseCard("Сума");

            await test.step("Open the lesson and the tab `Вправи`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await expect(sum.locators.codeInput).toHaveValue(
                    "function solve(a, b) {}",
                );
                await expect(sum.locators.passedMark).toBeHidden();
            });

            await test.step("Replace the code with `function solve(a, b) { return a + b; }` and click `Запустити тести`", async () => {
                await sum.enterCode(correctSum);
                await sum.runTests();
                await expect(sum.locators.status).toHaveText(allTestsPassed);
                await expect(sum.locators.passedMark).toBeVisible();
            });

            await test.step("Reload and open the tab `Вправи`", async () => {
                await lessonPage.reload();
                await lessonPage.openExercisesTab();
                await expect(sum.locators.codeInput).toHaveValue(correctSum);
                await expect(sum.locators.passedMark).toBeVisible();
            });
        },
    );

    test(
        "[E2E-0804] Wrong solution shows the failed tests and isn't a pass",
        { tag: ["@e2e", "@exercises"] },
        async ({ createEnrolledLesson, signedInStudent: _, lessonPage }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with `Сума` and enrol the student", () =>
                    createEnrolledLesson(fullSumExercise));

            const sum = lessonPage.exerciseCard("Сума");

            await test.step("Open the lesson and the tab `Вправи`, replace the code with `function solve(a, b) { return a - b; }` and click `Запустити тести`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await sum.enterCode(wrongSum);
                await sum.runTests();
                await expect(sum.locators.status).toHaveText(
                    "✗ Тест 1: очікується 5, отримано -1\n✓ Тест 2\n✗ Тест 3: очікується 0, отримано -2",
                );
                await expect(sum.locators.passedMark).toBeHidden();
            });

            await test.step("Reload and open the tab `Вправи`", async () => {
                await lessonPage.reload();
                await lessonPage.openExercisesTab();
                await expect(sum.locators.codeInput).toHaveValue(wrongSum);
                await expect(sum.locators.passedMark).toBeHidden();
            });

            await test.step("Replace the code with `function solve(a, b) { return a + b; }` and click `Запустити тести`", async () => {
                await sum.enterCode(correctSum);
                await sum.runTests();
                await expect(sum.locators.passedMark).toBeVisible();
            });
        },
    );

    // Known bug B3: code whose last line has a `//` comment is reported as having no `solve`
    test.fail(
        "[E2E-0805] Correct solution that ends with a line comment passes",
        { tag: ["@e2e", "@exercises"] },
        async ({ createEnrolledLesson, signedInStudent: _, lessonPage }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with `Сума` and enrol the student", () =>
                    createEnrolledLesson(fullSumExercise));

            const sum = lessonPage.exerciseCard("Сума");

            await test.step("Open the lesson and the tab `Вправи`, replace the code with the two lines `function solve(a, b) { return a + b; }` and `// готово`, and click `Запустити тести`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await sum.enterCode(`${correctSum}\n// готово`);
                // Not `runTests`: with the bug no attempt is sent, and the wait would time out first
                await sum.clickRunTests();
                await expect(sum.locators.status).toHaveText(allTestsPassed);
                await expect(sum.locators.passedMark).toBeVisible();
            });
        },
    );

    test(
        "[E2E-0806] Object key order doesn't matter",
        { tag: ["@e2e", "@exercises"] },
        async ({ createEnrolledLesson, signedInStudent: _, lessonPage }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with `Порівняння` and enrol the student", () =>
                    createEnrolledLesson(comparisonExercise));

            const comparison = lessonPage.exerciseCard("Порівняння");

            await test.step("Open the lesson and the tab `Вправи`, replace the code with `function solve() { return { b: [1, 2], a: 1 }; }` and click `Запустити тести`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await comparison.enterCode(
                    "function solve() { return { b: [1, 2], a: 1 }; }",
                );
                await comparison.runTests();
                await expect(comparison.locators.status).toHaveText("✓ Тест 1");
                await expect(comparison.locators.passedMark).toBeVisible();
            });
        },
    );

    const mismatchCases = [
        {
            testId: "E2E-0807",
            title: "Different array order fails",
            code: "function solve() { return { a: 1, b: [2, 1] }; }",
            statusLine:
                '✗ Тест 1: очікується {"a":1,"b":[1,2]}, отримано {"a":1,"b":[2,1]}',
        },
        {
            testId: "E2E-0808",
            title: "Number returned as text fails",
            code: 'function solve() { return { a: "1", b: [1, 2] }; }',
            statusLine:
                '✗ Тест 1: очікується {"a":1,"b":[1,2]}, отримано {"a":"1","b":[1,2]}',
        },
    ];

    for (const row of mismatchCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@exercises"] },
            async ({
                createEnrolledLesson,
                signedInStudent: _,
                lessonPage,
            }) => {
                const { courseId, chapterId } =
                    await test.step("Create a course with `Порівняння` and enrol the student", () =>
                        createEnrolledLesson(comparisonExercise));

                const comparison = lessonPage.exerciseCard("Порівняння");

                await test.step("Open the lesson and the tab `Вправи`, replace the code with the one from the table and click `Запустити тести`", async () => {
                    await lessonPage.openById(courseId, chapterId);
                    await lessonPage.openExercisesTab();
                    await comparison.enterCode(row.code);
                    await comparison.runTests();
                    await expect(comparison.locators.status).toHaveText(
                        row.statusLine,
                    );
                    await expect(comparison.locators.passedMark).toBeHidden();
                });
            },
        );
    }

    test(
        "[E2E-0814] Async solution passes",
        { tag: ["@e2e", "@exercises"] },
        async ({ createEnrolledLesson, signedInStudent: _, lessonPage }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with `Сума` and enrol the student", () =>
                    createEnrolledLesson(fullSumExercise));

            const sum = lessonPage.exerciseCard("Сума");

            await test.step("Open the lesson and the tab `Вправи`, replace the code with `async function solve(a, b) { return await Promise.resolve(a + b); }` and click `Запустити тести`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await sum.enterCode(
                    "async function solve(a, b) { return await Promise.resolve(a + b); }",
                );
                await sum.runTests();
                await expect(sum.locators.status).toHaveText(allTestsPassed);
                await expect(sum.locators.passedMark).toBeVisible();
            });
        },
    );
});
