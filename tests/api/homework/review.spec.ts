// plan: specs/homework.plan.md
import type { ReviewData } from "@api";
import { messages } from "@data";
import { expect, test } from "@fixtures";

const firstAnswer = "Перша відповідь";

test.describe("Review through the API", () => {
    test(
        "[API-0910] Student can't replace accepted homework",
        { tag: ["@api", "@homework"] },
        async ({ adminApi, studentApi, createSubmittedLesson }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with accepted homework", async () => {
                    const lesson = await createSubmittedLesson(firstAnswer);
                    await adminApi.homework.reviewHomework(
                        lesson.courseId,
                        lesson.submissionId,
                        { status: "ACCEPTED", feedback: "Добре" },
                    );
                    return lesson;
                });

            const submission =
                await test.step("Read the submission", async () => {
                    const lesson = await studentApi.chapters.getChapter(
                        courseId,
                        chapterId,
                    );
                    expect(lesson.submission).toMatchObject({
                        content: firstAnswer,
                        status: "ACCEPTED",
                        feedback: "Добре",
                    });
                    return lesson.submission;
                });

            await test.step('Send `{"content":"Друга відповідь"}` to the homework endpoint as the student', async () => {
                const response =
                    await studentApi.homework.submitHomeworkRequest(
                        courseId,
                        chapterId,
                        { content: "Друга відповідь" },
                    );
                expect(response.status()).toBe(409);
                expect(await response.json()).toEqual({
                    error: messages.homeworkAccepted,
                });
            });

            await test.step("Read the submission again", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.submission).toEqual(submission);
            });
        },
    );

    test(
        "[API-0911] Admin returns accepted homework for revision and the student resubmits",
        { tag: ["@api", "@homework"] },
        async ({ adminApi, studentApi, createSubmittedLesson }) => {
            const { courseId, chapterId, submissionId } =
                await test.step("Create a course with accepted homework", async () => {
                    const lesson = await createSubmittedLesson(firstAnswer);
                    await adminApi.homework.reviewHomework(
                        lesson.courseId,
                        lesson.submissionId,
                        { status: "ACCEPTED", feedback: "" },
                    );
                    return lesson;
                });

            await test.step("Read the submission", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.submission).toMatchObject({ status: "ACCEPTED" });
            });

            await test.step('As the admin, send `{"status":"REVISION","feedback":"  Перевірте ще раз  "}`', async () => {
                const response = await adminApi.homework.reviewHomeworkRequest(
                    courseId,
                    submissionId,
                    { status: "REVISION", feedback: "  Перевірте ще раз  " },
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Read the returned submission", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.submission).toMatchObject({
                    status: "REVISION",
                    feedback: "Перевірте ще раз",
                    content: firstAnswer,
                });
            });

            await test.step('Send `{"content":"Друга відповідь"}` to the homework endpoint as the student', async () => {
                const response =
                    await studentApi.homework.submitHomeworkRequest(
                        courseId,
                        chapterId,
                        { content: "Друга відповідь" },
                    );
                expect(response.status()).toBe(200);
            });

            await test.step("Read the resubmitted work", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.submission).toMatchObject({
                    id: submissionId,
                    content: "Друга відповідь",
                    status: "PENDING",
                    feedback: "",
                });
            });
        },
    );

    const invalidReviews = [
        {
            testId: "API-0912",
            title: "Revision without a comment",
            body: { status: "REVISION" },
            error: messages.revisionCommentRequired,
        },
        {
            testId: "API-0913",
            title: "Revision with an empty comment",
            body: { status: "REVISION", feedback: "" },
            error: messages.revisionCommentRequired,
        },
        {
            testId: "API-0914",
            title: "Revision with a blank comment",
            body: { status: "REVISION", feedback: "  \n " },
            error: messages.revisionCommentRequired,
        },
        {
            testId: "API-0915",
            title: "Unknown status",
            body: { status: "PENDING", feedback: "x" },
            error: messages.unknownReviewStatus,
        },
        {
            testId: "API-0916",
            title: "Review without a status",
            body: { feedback: "x" },
            error: messages.reviewStatusMissing,
        },
        {
            testId: "API-0917",
            title: "Comment that isn't text",
            body: { status: "ACCEPTED", feedback: 5 },
            error: messages.feedbackNotText,
        },
        {
            testId: "API-0918",
            title: "Comment of 5001 characters",
            body: { status: "REVISION", feedback: "b".repeat(5001) },
            error: messages.feedbackTooLong,
        },
    ];

    for (const row of invalidReviews) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@homework"] },
            async ({ adminApi, studentApi, createSubmittedLesson }) => {
                const { courseId, chapterId, submissionId } =
                    await test.step("Create a course with homework that the student has sent", () =>
                        createSubmittedLesson(firstAnswer));

                const submission =
                    await test.step("Read the submission", async () => {
                        const lesson = await studentApi.chapters.getChapter(
                            courseId,
                            chapterId,
                        );
                        expect(lesson.submission).toMatchObject({
                            status: "PENDING",
                            feedback: "",
                        });
                        return lesson.submission;
                    });

                await test.step("As the admin, send the body from the table for the submission", async () => {
                    const response =
                        await adminApi.homework.reviewHomeworkRequest(
                            courseId,
                            submissionId,
                            row.body,
                        );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Read the submission again", async () => {
                    const lesson = await studentApi.chapters.getChapter(
                        courseId,
                        chapterId,
                    );
                    expect(lesson.submission).toEqual(submission);
                });
            },
        );
    }

    test(
        "[API-0919] A comment of 5000 characters is accepted and trimmed",
        { tag: ["@api", "@homework"] },
        async ({ adminApi, studentApi, createSubmittedLesson }) => {
            const comment = "b".repeat(5000);

            const { courseId, chapterId, submissionId } =
                await test.step("Create a course with homework that the student has sent", () =>
                    createSubmittedLesson(firstAnswer));

            await test.step("As the admin, send `status` `REVISION` with `feedback` of a space, `b` repeated 5000 times and a space", async () => {
                const response = await adminApi.homework.reviewHomeworkRequest(
                    courseId,
                    submissionId,
                    { status: "REVISION", feedback: ` ${comment} ` },
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Read the submission", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.submission).toMatchObject({
                    status: "REVISION",
                    feedback: comment,
                });
            });
        },
    );

    test(
        "[API-0920] Reviewing an unknown submission is rejected",
        { tag: ["@api", "@homework"] },
        async ({ adminApi, studentApi, createSubmittedLesson }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with homework that the student has sent", () =>
                    createSubmittedLesson(firstAnswer));

            await test.step('As the admin, send `{"status":"ACCEPTED","feedback":""}` to `PATCH /api/courses/<courseId>/reviews/<random UUID>`', async () => {
                const review: ReviewData = {
                    status: "ACCEPTED",
                    feedback: "",
                };
                const response = await adminApi.homework.reviewHomeworkRequest(
                    courseId,
                    crypto.randomUUID(),
                    review,
                );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.submissionNotFound,
                });
            });

            await test.step("Read the student's submission", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.submission).toMatchObject({ status: "PENDING" });
            });
        },
    );

    test(
        "[API-0921] Admin accepts returned work without a resubmission",
        { tag: ["@api", "@homework"] },
        async ({ adminApi, studentApi, createSubmittedLesson }) => {
            const { courseId, chapterId, submissionId } =
                await test.step("Create a course with returned homework", async () => {
                    const lesson = await createSubmittedLesson(firstAnswer);
                    await adminApi.homework.reviewHomework(
                        lesson.courseId,
                        lesson.submissionId,
                        { status: "REVISION", feedback: "Додайте тести" },
                    );
                    return lesson;
                });

            await test.step("Read the submission", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.submission).toMatchObject({
                    status: "REVISION",
                    feedback: "Додайте тести",
                });
            });

            await test.step('As the admin, send `{"status":"ACCEPTED"}`, without `feedback`', async () => {
                const response = await adminApi.homework.reviewHomeworkRequest(
                    courseId,
                    submissionId,
                    { status: "ACCEPTED" },
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Read the accepted submission", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.submission).toMatchObject({
                    status: "ACCEPTED",
                    feedback: "",
                    content: firstAnswer,
                });
            });
        },
    );

    test(
        "[API-0922] A submission survives clearing the chapter's homework",
        { tag: ["@api", "@homework"] },
        async ({ adminApi, studentApi, createSubmittedLesson }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with accepted homework", async () => {
                    const lesson = await createSubmittedLesson(firstAnswer);
                    await adminApi.homework.reviewHomework(
                        lesson.courseId,
                        lesson.submissionId,
                        { status: "ACCEPTED", feedback: "Добре" },
                    );
                    return lesson;
                });

            // A PATCH resets the fields that it leaves out
            const saveHomework = (homework: string) =>
                adminApi.chapters.updateChapterRequest(courseId, chapterId, {
                    title: "Перший розділ",
                    notes: "",
                    video_url: "",
                    homework,
                    published: true,
                });

            const submission =
                await test.step("Read the submission", async () => {
                    const lesson = await studentApi.chapters.getChapter(
                        courseId,
                        chapterId,
                    );
                    expect(lesson.submission).toMatchObject({
                        content: firstAnswer,
                        status: "ACCEPTED",
                        feedback: "Добре",
                    });
                    return lesson.submission;
                });

            await test.step('As the admin, save the chapter with `homework` `""` and its other fields unchanged (`PATCH /api/courses/:courseId/chapters/:chapterId`)', async () => {
                const response = await saveHomework("");
                expect(response.status()).toBe(200);
            });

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

            await test.step("As the admin, save the chapter with the homework `Нове завдання`", async () => {
                const response = await saveHomework("Нове завдання");
                expect(response.status()).toBe(200);
            });

            await test.step("Read the submission again", async () => {
                const lesson = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(lesson.submission).toEqual(submission);
            });
        },
    );
});
