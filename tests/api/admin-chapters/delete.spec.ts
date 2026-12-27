// plan: specs/admin-chapters.plan.md
import { homeworkTask, messages, namedQuiz, quizExercise } from "@data";
import { expect, test } from "@fixtures";

/** A lesson with the student's work: read, the quiz passed, the homework sent. */
const workedLesson = {
    read: true,
    exercises: [{ passed: 1 }],
    submission: { status: "PENDING" },
};

const chapterNotFound = { error: messages.chapterNotFound };

test.describe("Deleting through the API", () => {
    test(
        "[API-1302] Deleting a chapter removes its exercises and students' work, and nothing of another chapter",
        { tag: ["@api", "@admin-chapters"] },
        async ({
            createEnrolledCourse,
            doChapterWork,
            adminApi,
            studentApi,
        }) => {
            const { a, b, submissionId } =
                await test.step("Create two chapters with the student's work", async () => {
                    const chapter = {
                        homework: homeworkTask,
                        exercises: [quizExercise],
                    };
                    const {
                        chapters: [a, b],
                    } = await createEnrolledCourse(chapter, {
                        ...chapter,
                        title: "Другий розділ",
                    });
                    const work = {
                        read: true,
                        quiz: "right",
                        homework: "pending",
                    } as const;
                    await doChapterWork(a, work);
                    await doChapterWork(b, work);
                    const submissionId =
                        await studentApi.chapters.getSubmissionId(
                            a.courseId,
                            a.chapterId,
                        );
                    return { a, b, submissionId };
                });

            const { courseId } = a;
            const [exerciseIdOfA] = a.exercises.map(({ id }) => id) as [string];

            await test.step("As the student, read the lessons of A and B", async () => {
                expect(
                    await studentApi.chapters.getChapter(
                        a.courseId,
                        a.chapterId,
                    ),
                ).toMatchObject(workedLesson);
                expect(
                    await studentApi.chapters.getChapter(
                        b.courseId,
                        b.chapterId,
                    ),
                ).toMatchObject(workedLesson);
            });

            await test.step("As the admin, send `DELETE` of A", async () => {
                const response = await adminApi.chapters.deleteChapterRequest(
                    courseId,
                    a.chapterId,
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("As the admin, read `GET /api/admin/courses/<courseId>` and `GET /api/admin/courses/<courseId>/chapters/<chapterA>`", async () => {
                const course =
                    await adminApi.courses.getAdminCourseRequest(courseId);
                expect(course.status()).toBe(200);
                const { chapters } = (await course.json()) as {
                    chapters: { id: string }[];
                };
                expect(chapters.map(({ id }) => id)).toEqual([b.chapterId]);

                const chapter = await adminApi.chapters.getAdminChapterRequest(
                    courseId,
                    a.chapterId,
                );
                expect(chapter.status()).toBe(404);
                expect(await chapter.json()).toEqual(chapterNotFound);
            });

            await test.step("As the student, read A's lesson and send A's quiz attempt with `{\"answer\":1}`", async () => {
                const lesson = await studentApi.chapters.getChapterRequest(
                    courseId,
                    a.chapterId,
                );
                expect(lesson.status()).toBe(404);
                expect(await lesson.json()).toEqual(chapterNotFound);

                const attempt =
                    await studentApi.exercises.attemptExerciseRequest(
                        courseId,
                        a.chapterId,
                        exerciseIdOfA,
                        { answer: 1 },
                    );
                expect(attempt.status()).toBe(404);
                expect(await attempt.json()).toEqual(chapterNotFound);
            });

            await test.step('As the admin, send `PATCH /api/courses/<courseId>/reviews/<submissionId>` with `{"status":"ACCEPTED","feedback":""}`', async () => {
                const response = await adminApi.homework.reviewHomeworkRequest(
                    courseId,
                    submissionId,
                    { status: "ACCEPTED", feedback: "" },
                );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.submissionNotFound,
                });
            });

            await test.step("As the student, read B's lesson", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    b.courseId,
                    b.chapterId,
                );
                expect(lesson).toMatchObject(workedLesson);
                expect(lesson.chapters.map(({ id }) => id)).toEqual([
                    b.chapterId,
                ]);
            });

            await test.step("As the admin, send `DELETE` of A again", async () => {
                const response = await adminApi.chapters.deleteChapterRequest(
                    courseId,
                    a.chapterId,
                );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual(chapterNotFound);
            });
        },
    );

    test(
        "[API-1365] Deleting an exercise removes only it and its results",
        { tag: ["@api", "@admin-chapters"] },
        async ({
            createEnrolledCourse,
            doChapterWork,
            adminApi,
            studentApi,
        }) => {
            const chapter =
                await test.step("Create a chapter with two quizzes and the student's work", async () => {
                    const {
                        chapters: [created],
                    } = await createEnrolledCourse({
                        homework: homeworkTask,
                        exercises: [quizExercise, namedQuiz("Другий квіз")],
                    });
                    await doChapterWork(created, {
                        read: true,
                        quiz: "right",
                        homework: "pending",
                    });
                    return created;
                });

            const { courseId, chapterId } = chapter;
            const [quizA, quizB] = chapter.exercises.map(({ id }) => id) as [
                string,
                string,
            ];
            const exerciseNotFound = { error: messages.exerciseNotFound };

            await test.step("As the student, read the lesson", async () => {
                expect(
                    await studentApi.chapters.getChapter(courseId, chapterId),
                ).toMatchObject({
                    read: true,
                    exercises: [{ passed: 1 }, { passed: 1 }],
                    submission: { status: "PENDING" },
                });
            });

            await test.step("As the admin, send `DELETE` of A", async () => {
                const response = await adminApi.exercises.deleteExerciseRequest(
                    courseId,
                    chapterId,
                    quizA,
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("As the student, read the lesson", async () => {
                expect(
                    await studentApi.chapters.getChapter(courseId, chapterId),
                ).toMatchObject({
                    read: true,
                    exercises: [{ id: quizB, passed: 1 }],
                    submission: { status: "PENDING" },
                });
            });

            await test.step('As the student, send A\'s attempt with `{"answer":1}`', async () => {
                const response =
                    await studentApi.exercises.attemptExerciseRequest(
                        courseId,
                        chapterId,
                        quizA,
                        { answer: 1 },
                    );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual(exerciseNotFound);
            });

            await test.step("As the admin, send `DELETE` of A again", async () => {
                const response = await adminApi.exercises.deleteExerciseRequest(
                    courseId,
                    chapterId,
                    quizA,
                );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual(exerciseNotFound);
            });
        },
    );
});
