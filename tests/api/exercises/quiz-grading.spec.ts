// plan: specs/exercises.plan.md
import { expect, test } from "@fixtures";
import { quizExercise } from "./exercises.data";

/** A quiz answer in JSON, also inside a script's escaped string. `saved_answer` doesn't match. */
const answerPattern = /\\*"answer\\*"\s*:/;

test.describe("The quiz answer stays on the server", () => {
    test(
        "[API-0801] Student's lesson and attempt responses don't reveal the quiz answer",
        { tag: ["@api", "@exercises"] },
        async ({ adminApi, studentApi, createEnrolledLesson }) => {
            const {
                courseId,
                chapterId,
                exerciseIds: [exerciseId],
            } = await test.step("Create a course with a quiz and enrol the student", () =>
                createEnrolledLesson(quizExercise));

            await test.step("As the admin, read `GET /api/admin/courses/<courseId>/chapters/<chapterId>`", async () => {
                const response = await adminApi.chapters.getAdminChapterRequest(
                    courseId,
                    chapterId,
                );
                expect(response.status()).toBe(200);
                const { exercises } = await response.json();
                expect(exercises).toMatchObject([
                    { id: exerciseId, answer: 1 },
                ]);
            });

            await test.step("As the student, read `GET /api/courses/<courseId>/chapters/<chapterId>`", async () => {
                const response = await studentApi.chapters.getChapterRequest(
                    courseId,
                    chapterId,
                );
                expect(response.status()).toBe(200);
                const { exercises } = await response.json();
                expect(exercises).toMatchObject([
                    { title: quizExercise.title },
                ]);
                expect(exercises[0]).not.toHaveProperty("answer");
            });

            await test.step('Send the attempt with `{"answer":0}`', async () => {
                const response =
                    await studentApi.exercises.attemptExerciseRequest(
                        courseId,
                        chapterId,
                        exerciseId,
                        { answer: 0 },
                    );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ passed: false });
            });

            await test.step("Read the lesson again", async () => {
                const response = await studentApi.chapters.getChapterRequest(
                    courseId,
                    chapterId,
                );
                const { exercises } = await response.json();
                expect(exercises).toMatchObject([
                    { passed: 0, saved_answer: "0" },
                ]);
                expect(exercises[0]).not.toHaveProperty("answer");
            });

            await test.step('Send the attempt with `{"answer":1}`', async () => {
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
        },
    );

    test(
        "[API-0802] Lesson page sends no quiz answer to the student",
        { tag: ["@api", "@exercises"] },
        async ({ adminApi, studentApi, createEnrolledLesson }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with a quiz and send a wrong answer", async () => {
                    const lesson = await createEnrolledLesson(quizExercise);
                    const response =
                        await studentApi.exercises.attemptExerciseRequest(
                            lesson.courseId,
                            lesson.chapterId,
                            lesson.exerciseIds[0],
                            { answer: 0 },
                        );
                    expect(response.status()).toBe(200);
                    return lesson;
                });

            await test.step("As the admin, read `GET /api/admin/courses/<courseId>/chapters/<chapterId>` as text", async () => {
                const response = await adminApi.chapters.getAdminChapterRequest(
                    courseId,
                    chapterId,
                );
                expect(await response.text()).toMatch(answerPattern);
            });

            await test.step("As the student, request `GET /learn/<courseId>/<chapterId>`", async () => {
                const response = await studentApi.chapters.getLessonPageRequest(
                    courseId,
                    chapterId,
                );
                expect(response.status()).toBe(200);
                const html = await response.text();
                expect(html).toContain(quizExercise.title);
                expect(html).toContain("saved_answer");
                expect(html).not.toMatch(answerPattern);
            });

            await test.step("Request the same URL with the header `RSC: 1`", async () => {
                const response = await studentApi.chapters.getLessonPageRequest(
                    courseId,
                    chapterId,
                    { headers: { RSC: "1" } },
                );
                expect(response.status()).toBe(200);
                expect(response.headers()["content-type"]).toContain(
                    "text/x-component",
                );
                const body = await response.text();
                expect(body).toContain(quizExercise.title);
                expect(body).toContain("saved_answer");
                expect(body).not.toMatch(answerPattern);
            });
        },
    );
});
