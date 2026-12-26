// plan: specs/drafts.plan.md
import { messages, quizExercise, workAnswer } from "@data";
import { expect, test, type CreatedCourse } from "@fixtures";

const draftTitle = "Чернетка розділу";
const secretPrefix = "SECRET-DRAFT";

const publishedSetup = { title: "Перший" };
const draftSetup = {
    title: draftTitle,
    notes: `${secretPrefix}-NOTES`,
    homework: `${secretPrefix}-HOMEWORK`,
    published: false,
    exercises: [quizExercise],
};

/** The IDs that the requests need. */
function idsOf({
    courseId,
    chapters: [published, draft],
}: CreatedCourse<[typeof publishedSetup, typeof draftSetup]>) {
    const [quizId = ""] = draft.exercises.map(({ id }) => id);
    return {
        courseId,
        chapterId: published.chapterId,
        draftChapterId: draft.chapterId,
        quizId,
    };
}

test.describe("Requests to a draft chapter", () => {
    test(
        "[API-1109] An enrolled student gets nothing of a draft chapter",
        { tag: ["@api", "@drafts"] },
        async ({ createEnrolledCourse, studentApi }) => {
            const course =
                await test.step("Create a course with a published and a draft chapter", () =>
                    createEnrolledCourse(publishedSetup, draftSetup));

            const { courseId, chapterId, draftChapterId } = idsOf(course);

            await test.step("Send `GET /api/courses/<courseId>/chapters/<draftChapterId>`", async () => {
                const response = await studentApi.chapters.getChapterRequest(
                    courseId,
                    draftChapterId,
                );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.chapterNotFound,
                });
            });

            await test.step("Request the page `GET /learn/<courseId>/<draftChapterId>`", async () => {
                const response = await studentApi.chapters.getLessonPageRequest(
                    courseId,
                    draftChapterId,
                );
                expect(response.status()).toBe(404);
                expect(await response.text()).not.toContain(secretPrefix);
            });

            await test.step("Send `GET /api/courses/<courseId>/chapters/<chapterId>` of the published chapter", async () => {
                const response = await studentApi.chapters.getChapterRequest(
                    courseId,
                    chapterId,
                );
                expect(response.status()).toBe(200);
                expect((await response.json()).chapters).toEqual([
                    { id: chapterId, title: publishedSetup.title },
                ]);
                const body = await response.text();
                expect(body).not.toContain(secretPrefix);
                expect(body).not.toContain(draftChapterId);
            });

            await test.step("Request the page `GET /learn/<courseId>/<chapterId>` and read the whole response body, including the data in its scripts", async () => {
                const response = await studentApi.chapters.getLessonPageRequest(
                    courseId,
                    chapterId,
                );
                expect(response.status()).toBe(200);
                const html = await response.text();
                expect(html).toContain(publishedSetup.title);
                expect(html).not.toContain(draftTitle);
                expect(html).not.toContain(secretPrefix);
                expect(html).not.toContain(draftChapterId);
            });
        },
    );

    test(
        "[API-1110] A draft chapter takes no progress, attempts or homework",
        { tag: ["@api", "@drafts"] },
        async ({ createEnrolledCourse, adminApi, studentApi }) => {
            const course =
                await test.step("Create a course with a published and a draft chapter", () =>
                    createEnrolledCourse(publishedSetup, draftSetup));

            const { courseId, draftChapterId, quizId } = idsOf(course);
            const chapterNotFound = { error: messages.chapterNotFound };

            await test.step('Send `POST …/chapters/<draftChapterId>/progress` with `{"done":true}`', async () => {
                const response = await studentApi.chapters.setProgressRequest(
                    courseId,
                    draftChapterId,
                    { done: true },
                );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual(chapterNotFound);
            });

            await test.step('Send `POST …/chapters/<draftChapterId>/exercises/<quizId>/attempt` with `{"answer":1}`', async () => {
                const response =
                    await studentApi.exercises.attemptExerciseRequest(
                        courseId,
                        draftChapterId,
                        quizId,
                        { answer: quizExercise.answer },
                    );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual(chapterNotFound);
            });

            await test.step('Send `POST …/chapters/<draftChapterId>/homework` with `{"content":"Відповідь студента"}`', async () => {
                const response =
                    await studentApi.homework.submitHomeworkRequest(
                        courseId,
                        draftChapterId,
                        { content: workAnswer },
                    );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual(chapterNotFound);
            });

            await test.step("As the admin, publish the draft chapter, and read its lesson as the student", async () => {
                await adminApi.chapters.updateChapter(
                    courseId,
                    draftChapterId,
                    {
                        title: draftSetup.title,
                        notes: draftSetup.notes,
                        video_url: "",
                        homework: draftSetup.homework,
                        published: true,
                    },
                );
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    draftChapterId,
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
