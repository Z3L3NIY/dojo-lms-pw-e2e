// plan: specs/access-control.plan.md
import { createCourseData, messages } from "@data";
import { expect, test, type Api, type Cleanup } from "@fixtures";
import {
    chapterTitle,
    codeExercise,
    homeworkTask,
    quizExercise,
    secondAnswer,
    textFile,
} from "./access-control.data";

type LessonIds = {
    courseId: string;
    chapterId: string;
    quizId: string;
    codeId: string;
    fileId: string;
};

/** A published course whose chapter has homework, a quiz, a code exercise and a file. */
async function createLesson(
    adminApi: Api,
    cleanup: Cleanup,
): Promise<LessonIds> {
    const courseId = await adminApi.courses.createCourse(createCourseData());
    cleanup.addCourse(courseId);
    const chapterId = await adminApi.chapters.createChapter(courseId, {
        title: chapterTitle,
        homework: homeworkTask,
        published: true,
    });
    const quizId = await adminApi.exercises.createExercise(
        courseId,
        chapterId,
        quizExercise,
    );
    const codeId = await adminApi.exercises.createExercise(
        courseId,
        chapterId,
        codeExercise,
    );
    const fileId = await adminApi.attachments.uploadAttachment(
        courseId,
        textFile(),
    );
    return { courseId, chapterId, quizId, codeId, fileId };
}

test.describe("Lessons and files are closed to an unenrolled student", () => {
    const rejectedCases = [
        {
            testId: "API-0774",
            title: "Unenrolled student can't read a lesson",
            send: (api: Api, lesson: LessonIds) =>
                api.chapters.getChapterRequest(
                    lesson.courseId,
                    lesson.chapterId,
                ),
        },
        {
            testId: "API-0775",
            title: "Unenrolled student can't download a course file",
            send: (api: Api, lesson: LessonIds) =>
                api.attachments.downloadAttachmentRequest(
                    lesson.courseId,
                    lesson.fileId,
                ),
        },
        {
            testId: "API-0776",
            title: "Unenrolled student can't mark a chapter as read",
            send: (api: Api, lesson: LessonIds) =>
                api.chapters.setProgressRequest(
                    lesson.courseId,
                    lesson.chapterId,
                    { done: true },
                ),
        },
        {
            testId: "API-0777",
            title: "Unenrolled student can't answer a quiz",
            send: (api: Api, lesson: LessonIds) =>
                api.exercises.attemptExerciseRequest(
                    lesson.courseId,
                    lesson.chapterId,
                    lesson.quizId,
                    { answer: 0 },
                ),
        },
        {
            testId: "API-0778",
            title: "Unenrolled student can't send a code result",
            send: (api: Api, lesson: LessonIds) =>
                api.exercises.attemptExerciseRequest(
                    lesson.courseId,
                    lesson.chapterId,
                    lesson.codeId,
                    { code: "function solve(a) { return a; }", passed: true },
                ),
        },
        {
            testId: "API-0779",
            title: "Unenrolled student can't send homework",
            send: (api: Api, lesson: LessonIds) =>
                api.homework.submitHomeworkRequest(
                    lesson.courseId,
                    lesson.chapterId,
                    { content: secondAnswer },
                ),
        },
    ];

    for (const row of rejectedCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@access-control"] },
            async ({ adminApi, studentApi, cleanup }) => {
                const lesson =
                    await test.step("Create a published course with a lesson and a file", () =>
                        createLesson(adminApi, cleanup));

                await test.step("Send the request from the table as the student", async () => {
                    const response = await row.send(studentApi, lesson);
                    expect(response.status()).toBe(403);
                    expect(await response.json()).toEqual({
                        error: messages.enrolFirst,
                    });
                });

                await test.step("Enrol the student and read the lesson", async () => {
                    await studentApi.enrolments.enrol(lesson.courseId);
                    const state = await studentApi.chapters.getChapter(
                        lesson.courseId,
                        lesson.chapterId,
                    );
                    expect(state.read).toBe(false);
                    expect(state.submission).toBeNull();
                    expect(state.exercises).toMatchObject([
                        { id: lesson.quizId, passed: 0, saved_answer: "" },
                        { id: lesson.codeId, passed: 0, saved_answer: "" },
                    ]);
                });

                await test.step("Send the same request again", async () => {
                    const response = await row.send(studentApi, lesson);
                    expect(response.status()).toBe(200);
                });
            },
        );
    }
});
