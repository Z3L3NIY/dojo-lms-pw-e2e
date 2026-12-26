// plan: specs/exercises.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";
import { codeExercise, quizExercise } from "./exercises.data";

/** The longest code the app accepts. */
const longestCode = "x".repeat(20_000);

test.describe("Rejected attempts", () => {
    const quizCases = [
        {
            testId: "API-0803",
            title: "Attempt without an answer is rejected",
            body: {},
        },
        {
            testId: "API-0804",
            title: "Negative answer is rejected",
            body: { answer: -1 },
        },
        {
            testId: "API-0805",
            title: "Answer after the last option is rejected",
            body: { answer: 3 },
        },
        {
            testId: "API-0806",
            title: "Answer sent as text is rejected",
            body: { answer: "1" },
        },
    ];

    for (const row of quizCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@exercises"] },
            async ({ studentApi, createEnrolledLesson }) => {
                const {
                    courseId,
                    chapterId,
                    exerciseIds: [exerciseId],
                } = await test.step("Create a course with a quiz and enrol the student", () =>
                    createEnrolledLesson(quizExercise));

                await test.step("Send the body from the table as the student", async () => {
                    const response =
                        await studentApi.exercises.attemptExerciseRequest(
                            courseId,
                            chapterId,
                            exerciseId,
                            row.body,
                        );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({
                        error: messages.chooseAnswer,
                    });
                });

                await test.step("Read the lesson", async () => {
                    const lesson = await studentApi.chapters.getChapter(
                        courseId,
                        chapterId,
                    );
                    expect(lesson.exercises).toMatchObject([
                        { passed: 0, saved_answer: "" },
                    ]);
                });

                await test.step('Send `{"answer":1}`', async () => {
                    const response =
                        await studentApi.exercises.attemptExerciseRequest(
                            courseId,
                            chapterId,
                            exerciseId,
                            { answer: 1 },
                        );
                    expect(response.status()).toBe(200);
                    expect(await response.json()).toEqual({ passed: true });
                });

                await test.step("Read the lesson again", async () => {
                    const lesson = await studentApi.chapters.getChapter(
                        courseId,
                        chapterId,
                    );
                    expect(lesson.exercises).toMatchObject([
                        { passed: 1, saved_answer: "1" },
                    ]);
                });
            },
        );
    }

    const codeCases = [
        {
            testId: "API-0807",
            title: "Code result without passed is rejected",
            body: { code: "function solve(a) { return a; }" },
        },
        {
            testId: "API-0808",
            title: "Code that isn't text is rejected",
            body: { code: 1, passed: true },
        },
        {
            testId: "API-0809",
            title: "Code over 20 000 characters is rejected",
            body: { code: `${longestCode}x`, passed: true },
        },
    ];

    for (const row of codeCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@exercises"] },
            async ({ studentApi, createEnrolledLesson }) => {
                const {
                    courseId,
                    chapterId,
                    exerciseIds: [exerciseId],
                } = await test.step("Create a course with a code exercise and enrol the student", () =>
                    createEnrolledLesson(codeExercise));

                await test.step("Send the body from the table as the student", async () => {
                    const response =
                        await studentApi.exercises.attemptExerciseRequest(
                            courseId,
                            chapterId,
                            exerciseId,
                            row.body,
                        );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({
                        error: messages.invalidRunResult,
                    });
                });

                await test.step("Read the lesson", async () => {
                    const lesson = await studentApi.chapters.getChapter(
                        courseId,
                        chapterId,
                    );
                    expect(lesson.exercises).toMatchObject([
                        { passed: 0, saved_answer: "" },
                    ]);
                });

                await test.step('Send `{"code":<20 000 characters "x">,"passed":true}`', async () => {
                    const response =
                        await studentApi.exercises.attemptExerciseRequest(
                            courseId,
                            chapterId,
                            exerciseId,
                            { code: longestCode, passed: true },
                        );
                    expect(response.status()).toBe(200);
                    expect(await response.json()).toEqual({ passed: true });
                });

                await test.step("Read the lesson again", async () => {
                    const lesson = await studentApi.chapters.getChapter(
                        courseId,
                        chapterId,
                    );
                    expect(lesson.exercises).toMatchObject([
                        { passed: 1, saved_answer: longestCode },
                    ]);
                });
            },
        );
    }
});
