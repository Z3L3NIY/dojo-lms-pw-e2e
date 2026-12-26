// plan: specs/access-control.plan.md
import { createCourseData } from "@data";
import { expect, test } from "@fixtures";
import {
    chapterTitle,
    fileContent,
    homeworkTask,
    quizExercise,
    textFile,
} from "./access-control.data";

const adminAnswer = "Відповідь адміна";

test.describe("The admin uses a lesson without enrolling", () => {
    test(
        "[API-0798] Admin reads and completes a draft lesson of a draft course",
        { tag: ["@api", "@access-control"] },
        async ({ adminApi, cleanup }) => {
            const { courseId, chapterId, quizId, fileId } =
                await test.step("Create a draft course with a draft chapter", async () => {
                    const courseId = await adminApi.courses.createCourse(
                        createCourseData({ published: false }),
                    );
                    cleanup.addCourse(courseId);
                    const chapterId = await adminApi.chapters.createChapter(
                        courseId,
                        {
                            title: chapterTitle,
                            homework: homeworkTask,
                            published: false,
                        },
                    );
                    const quizId = await adminApi.exercises.createExercise(
                        courseId,
                        chapterId,
                        quizExercise,
                    );
                    const fileId = await adminApi.attachments.uploadAttachment(
                        courseId,
                        textFile(),
                    );
                    return { courseId, chapterId, quizId, fileId };
                });

            await test.step("Send `GET /api/courses/<courseId>/chapters/<chapterId>`", async () => {
                const lesson = await adminApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.read).toBe(false);
                expect(lesson.submission).toBeNull();
                expect(lesson.exercises).toMatchObject([
                    { id: quizId, passed: 0 },
                ]);
            });

            await test.step("Download the file", async () => {
                const response =
                    await adminApi.attachments.downloadAttachmentRequest(
                        courseId,
                        fileId,
                    );
                expect(response.status()).toBe(200);
                expect(await response.text()).toBe(fileContent);
            });

            await test.step("Mark the chapter as read", async () => {
                const response = await adminApi.chapters.setProgressRequest(
                    courseId,
                    chapterId,
                    { done: true },
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Answer the quiz", async () => {
                const response =
                    await adminApi.exercises.attemptExerciseRequest(
                        courseId,
                        chapterId,
                        quizId,
                        { answer: 0 },
                    );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ passed: true });
            });

            await test.step("Send the homework", async () => {
                const response = await adminApi.homework.submitHomeworkRequest(
                    courseId,
                    chapterId,
                    { content: adminAnswer },
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Read the lesson again", async () => {
                const lesson = await adminApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.read).toBe(true);
                expect(lesson.exercises).toMatchObject([
                    { id: quizId, passed: 1 },
                ]);
                expect(lesson.submission).toMatchObject({
                    status: "PENDING",
                    content: adminAnswer,
                });
            });
        },
    );
});
