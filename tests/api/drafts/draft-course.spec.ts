// plan: specs/drafts.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Draft course requests", () => {
    const readerCases = [
        {
            testId: "API-1101",
            title: "Guest can't read a draft course",
            sender: "guestApi",
        },
        {
            testId: "API-1102",
            title: "Student can't read a draft course",
            sender: "studentApi",
        },
        {
            testId: "API-1103",
            title: "Admin gets no public draft course page",
            sender: "adminApi",
        },
    ] as const;

    for (const row of readerCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@drafts"] },
            async ({
                createCourseWithDraftTwin,
                adminApi,
                guestApi,
                studentApi,
            }) => {
                const sender = { adminApi, guestApi, studentApi }[row.sender];

                const { published, draft } =
                    await test.step("Create a published and a draft course", () =>
                        createCourseWithDraftTwin());

                await test.step("Read the draft course as the admin, `GET /api/admin/courses/<draftCourseId>`", async () => {
                    const response =
                        await adminApi.courses.getAdminCourseRequest(
                            draft.courseId,
                        );
                    expect(response.status()).toBe(200);
                    expect((await response.json()).course.published).toBe(0);
                });

                await test.step("Send `GET /api/courses/<draftCourseId>` as the sender from the table", async () => {
                    const response = await sender.courses.getCourseRequest(
                        draft.courseId,
                    );
                    expect(response.status()).toBe(404);
                    expect(await response.json()).toEqual({
                        error: messages.courseNotFound,
                    });
                });

                await test.step("Send `GET /api/courses?q=<title>` as the same sender", async () => {
                    const response = await sender.courses.getCoursesRequest(
                        published.title,
                    );
                    expect(response.status()).toBe(200);
                    const ids = (
                        (await response.json()) as { id: string }[]
                    ).map(({ id }) => id);
                    expect(ids).toContain(published.courseId);
                    expect(ids).not.toContain(draft.courseId);
                });

                await test.step("Request the page `GET /courses/<draftCourseId>` as the same sender", async () => {
                    const response =
                        await sender.courses.getCoursePageHtmlRequest(
                            draft.courseId,
                        );
                    expect(response.status()).toBe(404);
                });
            },
        );
    }

    const enrolmentCases = [
        {
            testId: "API-1104",
            title: "Student can't enrol in a draft",
            sender: "studentApi",
        },
        {
            testId: "API-1105",
            title: "Admin can't enrol in a draft",
            sender: "adminApi",
        },
    ] as const;

    for (const row of enrolmentCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@drafts"] },
            async ({ createCourseWithDraftTwin, adminApi, studentApi }) => {
                const sender = { adminApi, studentApi }[row.sender];

                const { draft } =
                    await test.step("Create a published and a draft course", () =>
                        createCourseWithDraftTwin());

                await test.step("Send `POST /api/courses/<draftCourseId>/enroll` as the sender from the table", async () => {
                    const response = await sender.enrolments.enrolRequest(
                        draft.courseId,
                    );
                    expect(response.status()).toBe(404);
                    expect(await response.json()).toEqual({
                        error: messages.courseNotFound,
                    });
                });
            },
        );
    }

    test(
        "[API-1111] An unenrolled student gets 404 for a draft course's lesson",
        { tag: ["@api", "@drafts"] },
        async ({ createCourseWithDraftTwin, studentApi }) => {
            const { draft } =
                await test.step("Create a published and a draft course", () =>
                    createCourseWithDraftTwin());

            const [{ chapterId }] = draft.chapters;

            await test.step("Send `GET /api/courses/<draftCourseId>/chapters/<chapterId>`", async () => {
                const response = await studentApi.chapters.getChapterRequest(
                    draft.courseId,
                    chapterId,
                );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.courseNotFound,
                });
            });

            await test.step("Request the page `GET /learn/<draftCourseId>/<chapterId>`", async () => {
                const response = await studentApi.chapters.getLessonPageRequest(
                    draft.courseId,
                    chapterId,
                );
                expect(response.status()).toBe(404);
            });
        },
    );
});
