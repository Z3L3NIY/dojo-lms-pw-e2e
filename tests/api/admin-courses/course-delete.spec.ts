// plan: specs/admin-courses.plan.md
import type { APIResponse } from "@playwright/test";
import type { AdminCourse } from "@api";
import {
    fileContent,
    homeworkTask,
    messages,
    quizExercise,
    textFile,
    workAnswer,
} from "@data";
import { expect, test } from "@fixtures";

const courseNotFound = {
    status: 404,
    body: { error: messages.courseNotFound },
};

/** What a request was answered with, to compare several answers by name. */
const answerOf = async (response: APIResponse) => ({
    status: response.status(),
    body: (await response.json()) as unknown,
});

test.describe("Deleting a course through the API", () => {
    test(
        "[API-0502] Deleting a course removes its chapters, files and students' work, and nothing of another course",
        { tag: ["@api", "@admin-courses"] },
        async ({
            createEnrolledCourse,
            doChapterWork,
            adminApi,
            studentApi,
        }) => {
            const createWorkedCourse = async () => {
                const {
                    courseId,
                    chapters: [chapter],
                } = await createEnrolledCourse({
                    homework: homeworkTask,
                    exercises: [quizExercise],
                });
                const fileId = await adminApi.attachments.uploadAttachment(
                    courseId,
                    textFile(),
                );
                await doChapterWork(chapter, {
                    read: true,
                    quiz: "right",
                    homework: "pending",
                });
                return { courseId, chapterId: chapter.chapterId, fileId };
            };

            const { a, b, submissionId } =
                await test.step("Create two courses with the student's work", async () => {
                    const a = await createWorkedCourse();
                    const b = await createWorkedCourse();
                    const submissionId =
                        await studentApi.chapters.getSubmissionId(
                            a.courseId,
                            a.chapterId,
                        );
                    return { a, b, submissionId };
                });

            const expectWorkKept = async (course: typeof a) => {
                const lesson = await studentApi.chapters.getChapterRequest(
                    course.courseId,
                    course.chapterId,
                );
                expect(lesson.status()).toBe(200);
                expect(await lesson.json()).toMatchObject({
                    read: true,
                    exercises: [{ passed: 1 }],
                    submission: { status: "PENDING", content: workAnswer },
                });

                const file =
                    await studentApi.attachments.downloadAttachmentRequest(
                        course.courseId,
                        course.fileId,
                    );
                expect(file.status()).toBe(200);
                expect(await file.text()).toBe(fileContent);
            };

            await test.step("As the student, read A's lesson and download A's file", async () => {
                await expectWorkKept(a);
            });

            await test.step("As the admin, send `DELETE /api/courses/<A>`", async () => {
                const response = await adminApi.courses.deleteCourseRequest(
                    a.courseId,
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("As the admin, read `GET /api/admin/courses/<A>`, `GET /api/admin/courses/<A>/chapters/<chapterA>` and `GET /api/admin/courses`", async () => {
                const answers = {
                    course: await answerOf(
                        await adminApi.courses.getAdminCourseRequest(
                            a.courseId,
                        ),
                    ),
                    chapter: await answerOf(
                        await adminApi.chapters.getAdminChapterRequest(
                            a.courseId,
                            a.chapterId,
                        ),
                    ),
                };
                expect(answers).toEqual({
                    course: courseNotFound,
                    chapter: courseNotFound,
                });

                const list = await adminApi.courses.getAdminCoursesRequest();
                expect(list.status()).toBe(200);
                const ids = ((await list.json()) as AdminCourse[]).map(
                    ({ id }) => id,
                );
                expect(ids).toContain(b.courseId);
                expect(ids).not.toContain(a.courseId);
            });

            await test.step("As the student, send `GET /api/courses/<A>`, read A's lesson, download A's file and send `POST …/chapters/<chapterA>/progress` with `{\"done\":true}`", async () => {
                const answers = {
                    course: await answerOf(
                        await studentApi.courses.getCourseRequest(a.courseId),
                    ),
                    lesson: await answerOf(
                        await studentApi.chapters.getChapterRequest(
                            a.courseId,
                            a.chapterId,
                        ),
                    ),
                    file: await answerOf(
                        await studentApi.attachments.downloadAttachmentRequest(
                            a.courseId,
                            a.fileId,
                        ),
                    ),
                    progress: await answerOf(
                        await studentApi.chapters.setProgressRequest(
                            a.courseId,
                            a.chapterId,
                            { done: true },
                        ),
                    ),
                };
                expect(answers).toEqual({
                    course: courseNotFound,
                    lesson: courseNotFound,
                    file: courseNotFound,
                    progress: courseNotFound,
                });
            });

            await test.step('As the admin, send `PATCH /api/courses/<A>/reviews/<submissionId>` with `{"status":"ACCEPTED","feedback":""}`', async () => {
                const response = await adminApi.homework.reviewHomeworkRequest(
                    a.courseId,
                    submissionId,
                    { status: "ACCEPTED", feedback: "" },
                );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.submissionNotFound,
                });
            });

            await test.step("As the student, read B's lesson and download B's file", async () => {
                await expectWorkKept(b);
            });

            await test.step("As the admin, send `DELETE /api/courses/<A>` again", async () => {
                const response = await adminApi.courses.deleteCourseRequest(
                    a.courseId,
                );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.courseNotFound,
                });
            });
        },
    );
});
