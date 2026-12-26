// plan: specs/exercises.plan.md
import { env } from "@config";
import { expect, test } from "@fixtures";
import { sandboxExercise, sandboxProbeCode } from "./exercises.data";

const networkProbes = [
    '"fetch":"blocked TypeError"',
    '"signOut":"blocked TypeError"',
    '"xhr":"blocked NetworkError"',
    '"importScripts":"blocked NetworkError"',
    '"import":"blocked TypeError"',
    '"webSocket":"blocked error"',
];

/** They show that the content security policy blocked the calls, not a missing server. */
const violatedDirectives = ["connect-src", "script-src-elem"];

const pageAndSessionProbes = [
    '"document":"undefined"',
    '"window":"undefined"',
    '"parent":"undefined"',
    '"localStorage":"undefined"',
    '"sessionStorage":"undefined"',
    '"cookieStore":"undefined"',
    '"origin":"null"',
    '"indexedDB":"blocked SecurityError"',
];

test.describe("Code sandbox", () => {
    test(
        "[E2E-0813] Student code can't reach the network, the page or the session",
        { tag: ["@e2e", "@exercises"] },
        async ({ createEnrolledLesson, signedInStudent: _, lessonPage }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with `Пісочниця` and enrol the student", () =>
                    createEnrolledLesson(sandboxExercise));

            const sandbox = lessonPage.exerciseCard("Пісочниця");

            await test.step("Open the lesson and the tab `Вправи`, put the code into the textbox `JavaScript` and click `Запустити тести`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await sandbox.enterCode(sandboxProbeCode(env.BASE_URL));
                await sandbox.runTests();
                await expect(sandbox.locators.status).toContainText(
                    "✗ Тест 1: очікується null, отримано {",
                );
            });

            for (const probe of networkProbes) {
                await test.step(`Check the network probes in the status: ${probe}`, async () => {
                    await expect(sandbox.locators.status).toContainText(probe);
                });
            }

            for (const directive of violatedDirectives) {
                await test.step(`Check the violations list: ${directive}`, async () => {
                    await expect(sandbox.locators.status).toContainText(
                        new RegExp(`"violations":\\[[^\\]]*"${directive}"`),
                    );
                });
            }

            for (const probe of pageAndSessionProbes) {
                await test.step(`Check the page and session probes: ${probe}`, async () => {
                    await expect(sandbox.locators.status).toContainText(probe);
                });
            }
        },
    );
});
