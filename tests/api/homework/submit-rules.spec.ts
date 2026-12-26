// plan: specs/homework.plan.md
import { blankHomework, messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Submission rules", () => {
    const invalidCases = [
        {
            testId: "API-0901",
            title: "Answer of 2 characters after trimming",
            body: { content: "  \n ab \t " },
            error: messages.answerRequired,
        },
        {
            testId: "API-0902",
            title: "Answer of only whitespace",
            body: { content: "     " },
            error: messages.answerRequired,
        },
        {
            testId: "API-0903",
            title: "Answer of 10 001 characters",
            body: { content: "a".repeat(10_001) },
            error: messages.answerTooLong,
        },
        {
            testId: "API-0904",
            title: "Body without `content`",
            body: {},
            error: messages.answerMissing,
        },
        {
            testId: "API-0905",
            title: "`content` that isn't text",
            body: { content: 123 },
            error: messages.answerNotText,
        },
    ];

    for (const row of invalidCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@homework"] },
            async ({ studentApi, createEnrolledHomeworkLesson }) => {
                const { courseId, chapterId } =
                    await test.step("Create a course with homework and enrol the student", () =>
                        createEnrolledHomeworkLesson());

                await test.step("Send the body from the table as the student", async () => {
                    const response =
                        await studentApi.homework.submitHomeworkRequest(
                            courseId,
                            chapterId,
                            row.body,
                        );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Read the student's submission", async () => {
                    const lesson = await studentApi.chapters.getChapter(
                        courseId,
                        chapterId,
                    );
                    expect(lesson.submission).toBeNull();
                });
            },
        );
    }

    test(
        "[API-0906] A chapter with whitespace-only homework takes no submission",
        { tag: ["@api", "@homework"] },
        async ({ adminApi, studentApi, createEnrolledHomeworkLesson }) => {
            const { courseId, chapterId } =
                await test.step("Create a chapter with whitespace-only homework and enrol the student", () =>
                    createEnrolledHomeworkLesson(blankHomework));

            await test.step("Read `GET /api/admin/courses/<courseId>/chapters/<chapterId>` as the admin", async () => {
                const response = await adminApi.chapters.getAdminChapterRequest(
                    courseId,
                    chapterId,
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toMatchObject({
                    chapter: { homework: "" },
                });
            });

            await test.step('Send `{"content":"Відповідь"}` as the student', async () => {
                const response =
                    await studentApi.homework.submitHomeworkRequest(
                        courseId,
                        chapterId,
                        { content: "Відповідь" },
                    );
                expect(response.status()).toBe(400);
                expect(await response.json()).toEqual({
                    error: messages.noHomework,
                });
            });

            await test.step("Read the student's submission", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.submission).toBeNull();
            });
        },
    );

    test(
        "[API-0907] A pending submission can't be replaced",
        { tag: ["@api", "@homework"] },
        async ({ studentApi, createSubmittedLesson }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with homework that the student has sent", () =>
                    createSubmittedLesson("Перша відповідь"));

            const submission =
                await test.step("Read the student's submission", async () => {
                    const lesson = await studentApi.chapters.getChapter(
                        courseId,
                        chapterId,
                    );
                    expect(lesson.submission).toMatchObject({
                        content: "Перша відповідь",
                        status: "PENDING",
                    });
                    return lesson.submission;
                });

            await test.step('Send `{"content":"Друга відповідь"}`', async () => {
                const response =
                    await studentApi.homework.submitHomeworkRequest(
                        courseId,
                        chapterId,
                        { content: "Друга відповідь" },
                    );
                expect(response.status()).toBe(409);
                expect(await response.json()).toEqual({
                    error: messages.homeworkPending,
                });
            });

            await test.step('Send `{"content":"ab"}`', async () => {
                const response =
                    await studentApi.homework.submitHomeworkRequest(
                        courseId,
                        chapterId,
                        { content: "ab" },
                    );
                expect(response.status()).toBe(400);
                expect(await response.json()).toEqual({
                    error: messages.answerRequired,
                });
            });

            await test.step("Read the student's submission again", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.submission).toEqual(submission);
            });
        },
    );

    const acceptedCases = [
        {
            testId: "API-0908",
            title: "3 characters between spaces",
            sent: "  abc  ",
            stored: "abc",
        },
        {
            testId: "API-0909",
            title: "10 000 characters between spaces",
            sent: `  ${"a".repeat(10_000)}  `,
            stored: "a".repeat(10_000),
        },
    ];

    for (const row of acceptedCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@homework"] },
            async ({ studentApi, createEnrolledHomeworkLesson }) => {
                const { courseId, chapterId } =
                    await test.step("Create a course with homework and enrol the student", () =>
                        createEnrolledHomeworkLesson());

                await test.step("Send the answer from the table as the student", async () => {
                    const response =
                        await studentApi.homework.submitHomeworkRequest(
                            courseId,
                            chapterId,
                            { content: row.sent },
                        );
                    expect(response.status()).toBe(200);
                    expect(await response.json()).toEqual({ ok: true });
                });

                await test.step("Read the student's submission", async () => {
                    const lesson = await studentApi.chapters.getChapter(
                        courseId,
                        chapterId,
                    );
                    expect(lesson.submission).toMatchObject({
                        status: "PENDING",
                        content: row.stored,
                    });
                });
            },
        );
    }
});
