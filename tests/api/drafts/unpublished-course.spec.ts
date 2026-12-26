// plan: specs/drafts.plan.md
import type { APIResponse } from "@playwright/test";
import {
    fileContent,
    homeworkTask,
    messages,
    quizExercise,
    textFile,
    workAnswer,
} from "@data";
import { expect, test, type CreatedCourse } from "@fixtures";

/** The course's chapter has homework and a quiz. */
const chapterSetup = { homework: homeworkTask, exercises: [quizExercise] };

/** The IDs that the student's requests need. */
function idsOf({ courseId, chapters }: CreatedCourse<[typeof chapterSetup]>) {
    const [{ chapterId, exercises }] = chapters;
    const [quizId = ""] = exercises.map(({ id }) => id);
    return { courseId, chapterId, quizId };
}

async function expectCourseNotFound(response: APIResponse) {
    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ error: messages.courseNotFound });
}

test.describe("Requests to an unpublished course", () => {
    test(
        "[API-1106] An enrolled student can't read an unpublished course",
        { tag: ["@api", "@drafts"] },
        async ({
            createEnrolledCourse,
            setCoursePublished,
            adminApi,
            studentApi,
        }) => {
            const { course, fileId } =
                await test.step("Create a course with a file and enrol the student", async () => {
                    const course = await createEnrolledCourse(chapterSetup);
                    const fileId = await adminApi.attachments.uploadAttachment(
                        course.courseId,
                        textFile(),
                    );
                    return { course, fileId };
                });

            const { courseId, chapterId } = idsOf(course);
            const readLesson = () =>
                studentApi.chapters.getChapterRequest(courseId, chapterId);
            const download = () =>
                studentApi.attachments.downloadAttachmentRequest(
                    courseId,
                    fileId,
                );

            await test.step("Read the lesson and download the file", async () => {
                expect((await readLesson()).status()).toBe(200);
                expect((await download()).status()).toBe(200);
            });

            await test.step("As the admin, unpublish the course", async () => {
                await setCoursePublished(course, false);
            });

            await test.step("Read the lesson and download the file again", async () => {
                await expectCourseNotFound(await readLesson());
                await expectCourseNotFound(await download());
            });

            await test.step("Send `GET /api/courses/<courseId>`", async () => {
                await expectCourseNotFound(
                    await studentApi.courses.getCourseRequest(courseId),
                );
            });

            await test.step("Request the page `GET /courses/<courseId>`", async () => {
                const response =
                    await studentApi.courses.getCoursePageHtmlRequest(courseId);
                expect(response.status()).toBe(404);
            });
        },
    );

    test(
        "[API-1107] Publishing again returns the lesson, the file and the student's work",
        { tag: ["@api", "@drafts"] },
        async ({
            createEnrolledCourse,
            doChapterWork,
            setCoursePublished,
            adminApi,
            studentApi,
        }) => {
            const { course, fileId } =
                await test.step("Create a course with a file and do the chapter's work", async () => {
                    const course = await createEnrolledCourse(chapterSetup);
                    const fileId = await adminApi.attachments.uploadAttachment(
                        course.courseId,
                        textFile(),
                    );
                    await doChapterWork(course.chapters[0], {
                        read: true,
                        quiz: "right",
                        homework: "pending",
                    });
                    return { course, fileId };
                });

            const { courseId, chapterId, quizId } = idsOf(course);

            await test.step("As the admin, unpublish the course", async () => {
                await setCoursePublished(course, false);
            });

            await test.step("Read the lesson", async () => {
                const response = await studentApi.chapters.getChapterRequest(
                    courseId,
                    chapterId,
                );
                expect(response.status()).toBe(404);
            });

            await test.step("As the admin, publish the course", async () => {
                await setCoursePublished(course, true);
            });

            await test.step("Read the lesson", async () => {
                const response = await studentApi.chapters.getChapterRequest(
                    courseId,
                    chapterId,
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toMatchObject({
                    read: true,
                    exercises: [{ id: quizId, passed: 1 }],
                    submission: { status: "PENDING", content: workAnswer },
                });
            });

            await test.step("Download the file", async () => {
                const response =
                    await studentApi.attachments.downloadAttachmentRequest(
                        courseId,
                        fileId,
                    );
                expect(response.status()).toBe(200);
                expect(await response.text()).toBe(fileContent);
            });
        },
    );

    test(
        "[API-1108] An unpublished course takes no progress, attempts or homework",
        { tag: ["@api", "@drafts"] },
        async ({ createEnrolledCourse, setCoursePublished, studentApi }) => {
            const course =
                await test.step("Create a course, enrol the student and unpublish it", async () => {
                    const created = await createEnrolledCourse(chapterSetup);
                    await setCoursePublished(created, false);
                    return created;
                });

            const { courseId, chapterId, quizId } = idsOf(course);

            await test.step('Send `POST …/chapters/<chapterId>/progress` with `{"done":true}`', async () => {
                await expectCourseNotFound(
                    await studentApi.chapters.setProgressRequest(
                        courseId,
                        chapterId,
                        { done: true },
                    ),
                );
            });

            await test.step('Send `POST …/chapters/<chapterId>/exercises/<quizId>/attempt` with `{"answer":1}`', async () => {
                await expectCourseNotFound(
                    await studentApi.exercises.attemptExerciseRequest(
                        courseId,
                        chapterId,
                        quizId,
                        { answer: quizExercise.answer },
                    ),
                );
            });

            await test.step('Send `POST …/chapters/<chapterId>/homework` with `{"content":"Відповідь студента"}`', async () => {
                await expectCourseNotFound(
                    await studentApi.homework.submitHomeworkRequest(
                        courseId,
                        chapterId,
                        { content: workAnswer },
                    ),
                );
            });

            await test.step("As the admin, publish the course, and read the lesson as the student", async () => {
                await setCoursePublished(course, true);
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.read).toBe(false);
                expect(lesson.exercises).toMatchObject([
                    { id: quizId, passed: 0 },
                ]);
                expect(lesson.submission).toBeNull();
            });
        },
    );
});
