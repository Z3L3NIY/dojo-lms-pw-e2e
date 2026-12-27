// plan: specs/admin-chapters.plan.md
import type { ChapterData } from "@api";
import { messages } from "@data";
import { expect, test } from "@fixtures";

/** The valid body of a chapter. */
const baseBody = {
    title: "QA Chapter",
    notes: "Notes",
    video_url: "",
    homework: "Homework",
    published: true,
};

/** An `https://` link of exactly `length` characters. */
const linkOfLength = (length: number) =>
    "https://example.test/".padEnd(length, "a");

test.describe("Chapter field validation", () => {
    const invalidCases: {
        testId: string;
        title: string;
        body: unknown;
        error: string;
    }[] = [
        {
            testId: "API-1311",
            title: "A `javascript:` video link is rejected",
            body: { ...baseBody, video_url: "javascript:alert(1)" },
            error: messages.linkRequired,
        },
        {
            testId: "API-1312",
            title: "An FTP video link is rejected",
            body: { ...baseBody, video_url: "ftp://example.test/a.mp4" },
            error: messages.linkRequired,
        },
        {
            testId: "API-1313",
            title: "A video link with a user name is rejected",
            body: {
                ...baseBody,
                video_url: "https://user@example.test/a.mp4",
            },
            error: messages.linkRequired,
        },
        {
            testId: "API-1314",
            title: "A video link with a password is rejected",
            body: {
                ...baseBody,
                video_url: "https://:pass@example.test/a.mp4",
            },
            error: messages.linkRequired,
        },
        {
            testId: "API-1315",
            title: "A relative video link is rejected",
            body: { ...baseBody, video_url: "/a.mp4" },
            error: messages.linkRequired,
        },
        {
            testId: "API-1316",
            title: "A chapter needs a title",
            body: { ...baseBody, title: undefined },
            error: messages.titleRequired,
        },
        {
            testId: "API-1317",
            title: "Spaces around a chapter title don't count",
            body: { ...baseBody, title: "   a   " },
            error: messages.titleTooShort,
        },
        {
            testId: "API-1318",
            title: "A chapter title over 180 characters",
            body: { ...baseBody, title: "a".repeat(181) },
            error: messages.titleTooLong,
        },
        {
            testId: "API-1319",
            title: "Notes over 60000 characters",
            body: { ...baseBody, notes: "a".repeat(60001) },
            error: messages.notesTooLong,
        },
        {
            testId: "API-1320",
            title: "A video link over 2000 characters",
            body: { ...baseBody, video_url: linkOfLength(2001) },
            error: messages.videoUrlTooLong,
        },
        {
            testId: "API-1321",
            title: "Homework over 10000 characters",
            body: { ...baseBody, homework: "a".repeat(10001) },
            error: messages.homeworkTooLong,
        },
        {
            testId: "API-1322",
            title: "A chapter's `published` must be a boolean",
            body: { ...baseBody, published: "true" },
            error: messages.publishedNotBoolean,
        },
        {
            testId: "API-1323",
            title: "Notes that aren't a string",
            body: { ...baseBody, notes: null },
            error: messages.notesNotText,
        },
        {
            testId: "API-1324",
            title: "A video link that isn't a string",
            body: { ...baseBody, video_url: 5 },
            error: messages.videoUrlNotText,
        },
        {
            testId: "API-1325",
            title: "Homework that isn't a string",
            body: { ...baseBody, homework: 5 },
            error: messages.homeworkNotText,
        },
        {
            testId: "API-1326",
            title: "A chapter body that isn't an object",
            body: [baseBody],
            error: messages.bodyNotObject,
        },
    ];

    for (const row of invalidCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@admin-chapters"] },
            async ({ createCourse, adminApi }) => {
                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a course with a draft chapter", () =>
                        createCourse({ published: false }));

                const before =
                    await test.step("Read `GET /api/admin/courses/<courseId>`", async () => {
                        const response =
                            await adminApi.courses.getAdminCourseRequest(
                                courseId,
                            );
                        expect(response.status()).toBe(200);
                        const body = await response.json();
                        expect(body.chapters).toHaveLength(1);
                        return body;
                    });

                await test.step("Send `POST …/chapters` with the row's body", async () => {
                    const response =
                        await adminApi.chapters.createChapterRequest(
                            courseId,
                            row.body,
                        );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Send `PATCH …/chapters/<chapterId>` with the same body", async () => {
                    const response =
                        await adminApi.chapters.updateChapterRequest(
                            courseId,
                            chapterId,
                            row.body,
                        );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Read `GET /api/admin/courses/<courseId>`", async () => {
                    const response =
                        await adminApi.courses.getAdminCourseRequest(courseId);
                    expect(response.status()).toBe(200);
                    expect(await response.json()).toEqual(before);
                });
            },
        );
    }

    type StoredChapter = Partial<
        Omit<ChapterData, "published"> & { published: 0 | 1 }
    >;

    const validCases: {
        testId: string;
        title: string;
        values: () => { sent: ChapterData; stored: StoredChapter };
    }[] = [
        {
            testId: "API-1327",
            title: "An `http` video link is accepted",
            values: () => {
                const video_url = "http://example.test/a.mp4";
                return {
                    sent: { title: "QA Chapter", video_url },
                    stored: { video_url },
                };
            },
        },
        {
            testId: "API-1328",
            title: "A scheme in capitals is accepted",
            values: () => {
                const video_url = "HTTPS://EXAMPLE.TEST/A.MP4";
                return {
                    sent: { title: "QA Chapter", video_url },
                    stored: { video_url },
                };
            },
        },
        {
            testId: "API-1329",
            title: "The shortest chapter gets the defaults",
            values: () => ({
                sent: { title: "  Яя  " },
                stored: {
                    title: "Яя",
                    notes: "",
                    video_url: "",
                    homework: "",
                    published: 0,
                },
            }),
        },
        {
            testId: "API-1330",
            title: "The longest chapter values are accepted",
            values: () => {
                const title = "a".repeat(180);
                const texts = {
                    notes: ` ${"n".repeat(59998)} `,
                    homework: ` ${"h".repeat(9998)} `,
                    video_url: linkOfLength(2000),
                };
                return {
                    sent: {
                        ...texts,
                        title: `  ${title}  `,
                        published: false,
                    },
                    stored: { ...texts, title, published: 0 },
                };
            },
        },
    ];

    for (const row of validCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@admin-chapters"] },
            async ({ createCourse, adminApi }) => {
                const { sent, stored } = row.values();

                const { courseId } = await test.step("Create a course", () =>
                    createCourse());

                const chapterId =
                    await test.step("Send `POST …/chapters` with the row's body", async () => {
                        const response =
                            await adminApi.chapters.createChapterRequest(
                                courseId,
                                sent,
                            );
                        expect(response.status()).toBe(201);
                        const { id } = (await response.json()) as {
                            id: string;
                        };
                        return id;
                    });

                await test.step("Read `GET /api/admin/courses/<courseId>/chapters/<chapterId>`", async () => {
                    const response =
                        await adminApi.chapters.getAdminChapterRequest(
                            courseId,
                            chapterId,
                        );
                    expect(response.status()).toBe(200);
                    expect((await response.json()).chapter).toMatchObject(
                        stored,
                    );
                });
            },
        );
    }
});
