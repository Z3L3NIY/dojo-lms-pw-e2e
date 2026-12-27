// plan: specs/admin-chapters.plan.md
import type { ExerciseData } from "@api";
import { messages, quizExercise } from "@data";
import { expect, test } from "@fixtures";

/** The valid body of a quiz. */
const quiz = {
    title: "QA Quiz",
    kind: "QUIZ",
    prompt: "p",
    options: ["a", "b"],
    answer: 0,
} satisfies ExerciseData;

/** The valid body of a JavaScript exercise. */
const code = {
    title: "QA Code",
    kind: "CODE",
    prompt: "p",
    tests: [{ input: [1], expected: 1 }],
} satisfies ExerciseData;

test.describe("Exercise field validation", () => {
    const invalidCases: {
        testId: string;
        title: string;
        body: unknown;
        error: string;
    }[] = [
        {
            testId: "API-1331",
            title: "A quiz with 1 option",
            body: { ...quiz, options: ["a"] },
            error: messages.quizOptionsRule,
        },
        {
            testId: "API-1332",
            title: "A quiz with 9 options",
            body: { ...quiz, options: Array(9).fill("a") },
            error: messages.quizOptionsRule,
        },
        {
            testId: "API-1333",
            title: "An answer that points at no option",
            body: { ...quiz, answer: 2 },
            error: messages.quizOptionsRule,
        },
        {
            testId: "API-1334",
            title: "A JavaScript exercise without tests",
            body: { ...code, tests: [] },
            error: messages.codeTestsRequired,
        },
        {
            testId: "API-1335",
            title: "A JavaScript exercise with 31 tests",
            body: { ...code, tests: Array(31).fill(code.tests[0]) },
            error: messages.tooManyTests,
        },
        {
            testId: "API-1336",
            title: "A test with 11 inputs",
            body: {
                ...code,
                tests: [{ input: Array(11).fill(1), expected: 1 }],
            },
            error: messages.tooManyInputs,
        },
        {
            testId: "API-1337",
            title: "An exercise title of 1 character",
            body: { ...quiz, title: "a" },
            error: messages.titleTooShort,
        },
        {
            testId: "API-1338",
            title: "An exercise title over 180 characters",
            body: { ...quiz, title: "a".repeat(181) },
            error: messages.titleTooLong,
        },
        {
            testId: "API-1339",
            title: "An empty task",
            body: { ...quiz, prompt: "" },
            error: messages.promptEmpty,
        },
        {
            testId: "API-1340",
            title: "A task over 10000 characters",
            body: { ...quiz, prompt: "a".repeat(10001) },
            error: messages.promptTooLong,
        },
        {
            testId: "API-1341",
            title: "A blank option",
            body: { ...quiz, options: ["a", "  "] },
            error: messages.secondOptionEmpty,
        },
        {
            testId: "API-1342",
            title: "An option over 1000 characters",
            body: { ...quiz, options: ["a", "b".repeat(1001)] },
            error: messages.secondOptionTooLong,
        },
        {
            testId: "API-1343",
            title: "Starter code over 20000 characters",
            body: { ...code, starter: "a".repeat(20001) },
            error: messages.starterTooLong,
        },
        {
            testId: "API-1344",
            title: "9 options of a JavaScript exercise",
            body: { ...code, options: Array(9).fill("a") },
            error: messages.quizOptionsRule,
        },
        {
            testId: "API-1345",
            title: "A negative answer",
            body: { ...quiz, answer: -1 },
            error: messages.answerTooSmall,
        },
        {
            testId: "API-1346",
            title: "An answer over 7",
            body: { ...quiz, answer: 8 },
            error: messages.answerTooBig,
        },
        {
            testId: "API-1347",
            title: "An answer that isn't a whole number",
            body: { ...quiz, answer: 0.5 },
            error: messages.answerNotWhole,
        },
        {
            testId: "API-1348",
            title: "An answer that isn't a number",
            body: { ...quiz, answer: "0" },
            error: messages.answerNotNumber,
        },
        {
            testId: "API-1349",
            title: "An exercise without a type",
            body: { ...quiz, kind: undefined },
            error: messages.kindRequired,
        },
        {
            testId: "API-1350",
            title: "An unknown type",
            body: { ...quiz, kind: "TEXT" },
            error: messages.unknownKind,
        },
        {
            testId: "API-1351",
            title: "Options that aren't a list",
            body: { ...quiz, options: "a" },
            error: messages.optionsNotList,
        },
        {
            testId: "API-1352",
            title: "Tests that aren't a list",
            body: { ...code, tests: "x" },
            error: messages.testsNotList,
        },
        {
            testId: "API-1353",
            title: "A test without `input`",
            body: { ...code, tests: [{ expected: 1 }] },
            error: messages.testInputRequired,
        },
        {
            testId: "API-1354",
            title: "A test without `expected`",
            body: { ...code, tests: [{ input: [] }] },
            error: messages.testExpectedRequired,
        },
        {
            testId: "API-1359",
            title: "An option that isn't a string",
            body: { ...quiz, options: [1, "b"] },
            error: messages.firstOptionNotText,
        },
        {
            testId: "API-1360",
            title: "A test that isn't an object",
            body: { ...code, tests: [5] },
            error: messages.firstTestNotObject,
        },
    ];

    for (const row of invalidCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@admin-chapters"] },
            async ({ createCourse, adminApi }) => {
                const {
                    courseId,
                    chapters: [{ chapterId, exercises }],
                } = await test.step("Create a course with a quiz", () =>
                    createCourse({ exercises: [quizExercise] }));

                const [quizId] = exercises.map(({ id }) => id) as [string];

                const before =
                    await test.step("Read `GET /api/admin/courses/<courseId>/chapters/<chapterId>`", async () => {
                        const response =
                            await adminApi.chapters.getAdminChapterRequest(
                                courseId,
                                chapterId,
                            );
                        expect(response.status()).toBe(200);
                        const body = await response.json();
                        expect(body.exercises).toHaveLength(1);
                        return body;
                    });

                await test.step("Send `POST …/exercises` with the row's body", async () => {
                    const response =
                        await adminApi.exercises.createExerciseRequest(
                            courseId,
                            chapterId,
                            row.body,
                        );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Send `PATCH …/exercises/<quizId>` with the same body", async () => {
                    const response =
                        await adminApi.exercises.updateExerciseRequest(
                            courseId,
                            chapterId,
                            quizId,
                            row.body,
                        );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Read `GET /api/admin/courses/<courseId>/chapters/<chapterId>`", async () => {
                    const response =
                        await adminApi.chapters.getAdminChapterRequest(
                            courseId,
                            chapterId,
                        );
                    expect(response.status()).toBe(200);
                    expect(await response.json()).toEqual(before);
                });
            },
        );
    }

    const validCases: {
        testId: string;
        title: string;
        values: () => {
            sent: ExerciseData;
            stored: Partial<ExerciseData>;
        };
    }[] = [
        {
            testId: "API-1355",
            title: "A quiz with 2 options and the shortest texts",
            values: () => ({
                sent: {
                    ...quiz,
                    title: "  Яя  ",
                    prompt: "p",
                    options: [" a ", "b"],
                    answer: 1,
                },
                stored: {
                    title: "Яя",
                    prompt: "p",
                    options: ["a", "b"],
                    answer: 1,
                },
            }),
        },
        {
            testId: "API-1356",
            title: "A quiz with 8 options and the longest texts",
            values: () => {
                const title = "t".repeat(180);
                const prompt = "p".repeat(10000);
                const longest = "o".repeat(1000);
                const others = ["b", "c", "d", "e", "f", "g", "h"];
                return {
                    sent: {
                        ...quiz,
                        title,
                        prompt,
                        options: [` ${longest} `, ...others],
                        answer: 7,
                    },
                    stored: {
                        title,
                        prompt,
                        options: [longest, ...others],
                        answer: 7,
                    },
                };
            },
        },
        {
            testId: "API-1357",
            title: "The largest JavaScript exercise",
            values: () => {
                const largest = {
                    starter: "s".repeat(20000),
                    tests: Array.from({ length: 30 }, () => ({
                        input: Array(10).fill(1),
                        expected: 1,
                    })),
                };
                return { sent: { ...code, ...largest }, stored: largest };
            },
        },
        {
            testId: "API-1358",
            title: "The smallest JavaScript exercise",
            values: () => {
                const tests = [{ input: [], expected: null }];
                return {
                    sent: { ...code, tests },
                    stored: { starter: "", tests },
                };
            },
        },
    ];

    for (const row of validCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@admin-chapters"] },
            async ({ createCourse, adminApi }) => {
                const { sent, stored } = row.values();

                const {
                    courseId,
                    chapters: [{ chapterId }],
                } = await test.step("Create a course with a chapter", () =>
                    createCourse({}));

                await test.step("Send `POST …/exercises` with the row's body", async () => {
                    const response =
                        await adminApi.exercises.createExerciseRequest(
                            courseId,
                            chapterId,
                            sent,
                        );
                    expect(response.status()).toBe(201);
                });

                await test.step("Read `GET /api/admin/courses/<courseId>/chapters/<chapterId>`", async () => {
                    const response =
                        await adminApi.chapters.getAdminChapterRequest(
                            courseId,
                            chapterId,
                        );
                    expect(response.status()).toBe(200);
                    const [exercise] = (await response.json()).exercises;
                    expect(exercise).toMatchObject({
                        options: expect.any(String),
                        tests: expect.any(String),
                    });
                    expect({
                        ...exercise,
                        options: JSON.parse(exercise.options),
                        tests: JSON.parse(exercise.tests),
                    }).toMatchObject(stored);
                });
            },
        );
    }
});
