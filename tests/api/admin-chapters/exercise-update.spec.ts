// plan: specs/admin-chapters.plan.md
import type { ExerciseData } from "@api";
import {
    createStudentCredentials,
    messages,
    quizExercise,
    sumExercise,
} from "@data";
import { expect, test, type Api } from "@fixtures";

/** The lesson as the user of `api` gets it; any status but 200 fails. */
const readLesson = (
    api: Api,
    { courseId, chapterId }: { courseId: string; chapterId: string },
) => api.chapters.getChapter(courseId, chapterId);

test.describe("Editing an exercise through the API", () => {
    test(
        "[API-1301] Changing an exercise resets every user's result for it, and only for it",
        { tag: ["@api", "@admin-chapters"] },
        async ({
            createEnrolledCourse,
            doChapterWork,
            adminApi,
            studentApi,
            guestApi,
            cleanup,
        }) => {
            const { chapter, quizId, codeId } =
                await test.step("Create a lesson in which two students and the admin have solved the exercises", async () => {
                    const {
                        courseId,
                        chapters: [chapter],
                    } = await createEnrolledCourse({
                        exercises: [quizExercise, sumExercise],
                    });
                    const [quizId, codeId] = chapter.exercises.map(
                        ({ id }) => id,
                    ) as [string, string];

                    const second = await guestApi.users.signUp(
                        createStudentCredentials(),
                    );
                    cleanup.addUser(second.id);
                    await guestApi.enrolments.enrol(courseId);

                    await doChapterWork(chapter, {
                        read: true,
                        quiz: "right",
                        code: "passed",
                    });
                    const rightAnswer = { answer: quizExercise.answer };
                    await guestApi.exercises.attemptExercise(
                        courseId,
                        chapter.chapterId,
                        quizId,
                        rightAnswer,
                    );
                    await adminApi.exercises.attemptExercise(
                        courseId,
                        chapter.chapterId,
                        quizId,
                        rightAnswer,
                    );
                    return { chapter, quizId, codeId };
                });

            const { courseId, chapterId } = chapter;

            const readLessons = async () => ({
                first: await readLesson(studentApi, chapter),
                second: await readLesson(guestApi, chapter),
                admin: await readLesson(adminApi, chapter),
            });
            /** A lesson in which the user has passed the quiz. */
            const quizPassed = {
                exercises: [{ id: quizId, passed: 1 }, { id: codeId }],
            };
            const passedByAll = {
                first: {
                    exercises: [
                        { id: quizId, passed: 1 },
                        { id: codeId, passed: 1 },
                    ],
                },
                second: quizPassed,
                admin: quizPassed,
            };

            await test.step("Read `<lesson>` as both students and the admin", async () => {
                expect(await readLessons()).toMatchObject(passedByAll);
            });

            await test.step("As the admin, send `PATCH` of the quiz with `answer: 5`", async () => {
                const response = await adminApi.exercises.updateExerciseRequest(
                    courseId,
                    chapterId,
                    quizId,
                    { ...quizExercise, answer: 5 },
                );
                expect(response.status()).toBe(400);
                expect(await response.json()).toEqual({
                    error: messages.quizOptionsRule,
                });
                expect(await readLessons()).toMatchObject(passedByAll);
            });

            await test.step("As the admin, send `PATCH` of the quiz with all its fields and the prompt `Оберіть варіант Б`", async () => {
                const response = await adminApi.exercises.updateExerciseRequest(
                    courseId,
                    chapterId,
                    quizId,
                    { ...quizExercise, prompt: "Оберіть варіант Б" },
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ id: quizId });
            });

            await test.step("Read `<lesson>` as both students and the admin", async () => {
                const quizReset = {
                    id: quizId,
                    passed: 0,
                    saved_answer: "",
                };
                const otherReader = {
                    exercises: [quizReset, { id: codeId }],
                };
                expect(await readLessons()).toMatchObject({
                    first: {
                        read: true,
                        exercises: [quizReset, { id: codeId, passed: 1 }],
                    },
                    second: otherReader,
                    admin: otherReader,
                });
            });
        },
    );

    type Quiz = typeof quizExercise;

    type ChangeCase = {
        testId: string;
        title: string;
        change: (quiz: Quiz) => ExerciseData;
    };

    const unchangedCases: ChangeCase[] = [
        {
            testId: "API-1361",
            title: "The same values keep the results",
            change: (quiz) => quiz,
        },
        {
            testId: "API-1362",
            title: "Outer spaces in the title and the options keep the results",
            change: (quiz) => ({
                ...quiz,
                title: `  ${quiz.title}  `,
                options: quiz.options.map((option) => `  ${option}  `),
            }),
        },
    ];

    for (const row of unchangedCases) {
        // B8 in known-issues.md: every successful save resets the results
        test.fail(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@admin-chapters"] },
            async ({ createEnrolledLesson, adminApi, studentApi }) => {
                const lesson =
                    await test.step("Create a lesson in which the student has passed the quiz", async () => {
                        const created =
                            await createEnrolledLesson(quizExercise);
                        await studentApi.exercises.attemptExercise(
                            created.courseId,
                            created.chapterId,
                            created.exerciseIds[0],
                            { answer: quizExercise.answer },
                        );
                        return created;
                    });

                const [quizId] = lesson.exerciseIds;
                const passed = {
                    exercises: [{ id: quizId, passed: 1, saved_answer: "1" }],
                };

                await test.step("Read `<lesson>` as the student", async () => {
                    expect(await readLesson(studentApi, lesson)).toMatchObject(
                        passed,
                    );
                });

                await test.step("As the admin, send `PATCH` of the quiz with all its fields and the change from the table", async () => {
                    const response =
                        await adminApi.exercises.updateExerciseRequest(
                            lesson.courseId,
                            lesson.chapterId,
                            quizId,
                            row.change(quizExercise),
                        );
                    expect(response.status()).toBe(200);
                    expect(await response.json()).toEqual({ id: quizId });
                });

                await test.step("Read `<lesson>` as the student", async () => {
                    expect(await readLesson(studentApi, lesson)).toMatchObject(
                        passed,
                    );
                });
            },
        );
    }

    const changedCases: ChangeCase[] = [
        {
            testId: "API-1363",
            title: "A new title resets the results",
            change: (quiz) => ({ ...quiz, title: "Новий квіз" }),
        },
        {
            testId: "API-1364",
            title: "Outer spaces in the task reset the results",
            change: (quiz) => ({ ...quiz, prompt: `  ${quiz.prompt}  ` }),
        },
    ];

    for (const row of changedCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@admin-chapters"] },
            async ({ createEnrolledLesson, adminApi, studentApi }) => {
                const lesson =
                    await test.step("Create a lesson in which the student has passed the quiz", async () => {
                        const created =
                            await createEnrolledLesson(quizExercise);
                        await studentApi.exercises.attemptExercise(
                            created.courseId,
                            created.chapterId,
                            created.exerciseIds[0],
                            { answer: quizExercise.answer },
                        );
                        return created;
                    });

                const [quizId] = lesson.exerciseIds;

                await test.step("Read `<lesson>` as the student", async () => {
                    expect(await readLesson(studentApi, lesson)).toMatchObject({
                        exercises: [{ id: quizId, passed: 1 }],
                    });
                });

                await test.step("As the admin, send `PATCH` of the quiz with all its fields and the change from the table", async () => {
                    const response =
                        await adminApi.exercises.updateExerciseRequest(
                            lesson.courseId,
                            lesson.chapterId,
                            quizId,
                            row.change(quizExercise),
                        );
                    expect(response.status()).toBe(200);
                    expect(await response.json()).toEqual({ id: quizId });
                });

                await test.step("Read `<lesson>` as the student", async () => {
                    expect(await readLesson(studentApi, lesson)).toMatchObject({
                        exercises: [
                            { id: quizId, passed: 0, saved_answer: "" },
                        ],
                    });
                });
            },
        );
    }
});
