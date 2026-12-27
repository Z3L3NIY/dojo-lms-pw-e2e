// plan: specs/api-contract.plan.md
import type { RequestOptions } from "@api";
import { createCourseData, messages } from "@data";
import { expect, test, type Api } from "@fixtures";
import { jsonRoutes, maxBodySize, padToSize } from "./api-contract.data";
import { createOwnCourse, type OwnCourse } from "./own-course";

/** Everything that an accepted request could have changed in the own course. */
async function readOwnCourse(
    adminApi: Api,
    studentApi: Api,
    { courseId, chapterId }: OwnCourse,
) {
    const responses = await Promise.all([
        adminApi.courses.getAdminCourseRequest(courseId),
        adminApi.chapters.getAdminChapterRequest(courseId, chapterId),
        adminApi.chapters.getChapterRequest(courseId, chapterId),
        studentApi.chapters.getChapterRequest(courseId, chapterId),
    ]);
    return Promise.all(
        responses.map(async (response) => ({
            status: response.status(),
            body: (await response.json()) as unknown,
        })),
    );
}

type BodyCase = {
    testId: string;
    title: string;
    /** What the test sends instead of the valid body. */
    body: (valid: object) => unknown;
    /** Replaces the default `Content-Type: application/json`. Even `undefined` here would remove it. */
    headers?: RequestOptions["headers"];
    status: number;
    error: string;
};

const bodyCases: BodyCase[] = [
    {
        testId: "API-1801",
        title: "Broken JSON is rejected",
        body: (valid) => JSON.stringify(valid).slice(0, -1),
        status: 400,
        error: messages.invalidJson,
    },
    {
        testId: "API-1802",
        title: "A body that isn't sent as JSON is rejected",
        body: (valid) => valid,
        headers: { "Content-Type": "text/plain" },
        status: 415,
        error: messages.jsonRequired,
    },
    {
        testId: "API-1803",
        title: "A body of 128 KiB and one byte is rejected",
        body: (valid) => padToSize(valid, maxBodySize + 1),
        status: 413,
        error: messages.requestTooLarge,
    },
    {
        testId: "API-1804",
        title: "A JSON array instead of an object is rejected",
        body: (valid) => [valid],
        status: 400,
        error: messages.bodyNotObject,
    },
    {
        testId: "API-1805",
        title: "A request without a body and `Content-Type` fails",
        body: () => undefined,
        status: 415,
        error: messages.jsonRequired,
    },
];

const contentTypeCases = [
    {
        testId: "API-1806",
        title: "A charset after `application/json` is fine",
        contentType: "application/json; charset=utf-8",
        status: 201,
        body: { id: expect.any(String) },
    },
    {
        testId: "API-1807",
        title: "`APPLICATION/JSON` is rejected",
        contentType: "APPLICATION/JSON",
        status: 415,
        body: { error: messages.jsonRequired },
    },
];

const partialTypeCases = [
    {
        testId: "API-1843",
        title: "`application/json` as a parameter is rejected",
        contentType: "text/plain; x=application/json",
    },
    {
        testId: "API-1844",
        title: "A type that starts with `application/json` is rejected",
        contentType: "application/jsonx",
    },
];

test.describe("Rejected request bodies", () => {
    for (const row of bodyCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@api-contract"] },
            async ({
                adminApi,
                studentApi,
                registeredStudent,
                createSubmittedLesson,
                cleanup,
            }) => {
                const own = await test.step("Create the own course", async () =>
                    createOwnCourse({
                        createSubmittedLesson,
                        adminApi,
                        registeredStudent,
                    }));

                const before =
                    await test.step("Read the course and the lesson as the admin and as the student", async () => {
                        const state = await readOwnCourse(
                            adminApi,
                            studentApi,
                            own,
                        );
                        expect(state.map(({ status }) => status)).toEqual([
                            200, 200, 200, 200,
                        ]);
                        return state;
                    });

                for (const route of jsonRoutes) {
                    await test.step(`Send ${route.name} as the admin`, async () => {
                        const response = await route.send(
                            adminApi,
                            own,
                            row.body(route.validBody(own)),
                            { headers: row.headers },
                            cleanup,
                        );
                        expect(response.status()).toBe(row.status);
                        expect(await response.json()).toEqual({
                            error: row.error,
                        });
                    });
                }

                await test.step("Read the four responses again", async () => {
                    expect(
                        await readOwnCourse(adminApi, studentApi, own),
                    ).toEqual(before);
                });
            },
        );
    }

    for (const row of contentTypeCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@api-contract"] },
            async ({ adminApi, cleanup }) => {
                await test.step("Send `POST /api/courses` with the header from the table", async () => {
                    const response = await adminApi.courses.createCourseRequest(
                        { title: createCourseData().title },
                        { headers: { "Content-Type": row.contentType } },
                    );
                    await cleanup.addCourseFrom(response);
                    expect(response.status()).toBe(row.status);
                    expect(await response.json()).toEqual(row.body);
                });
            },
        );
    }

    test(
        "[API-1808] A body of exactly 128 KiB is accepted",
        { tag: ["@api", "@api-contract"] },
        async ({ adminApi, cleanup }) => {
            await test.step("Send `POST /api/courses` with a body of exactly 131072 bytes", async () => {
                const body = padToSize(
                    { title: createCourseData().title },
                    maxBodySize,
                );
                expect(Buffer.byteLength(body)).toBe(131072);

                const response =
                    await adminApi.courses.createCourseRequest(body);
                await cleanup.addCourseFrom(response);
                expect(response.status()).toBe(201);
                expect(await response.json()).toEqual({
                    id: expect.any(String),
                });
            });
        },
    );

    test(
        "[API-1809] Sign-out and enrolment don't read a body",
        { tag: ["@api", "@api-contract"] },
        async ({ createCourse, studentApi }) => {
            const { courseId } =
                await test.step("Create a published course", () =>
                    createCourse());

            const plainText = { headers: { "Content-Type": "text/plain" } };

            await test.step("Send the enrolment with a broken plain-text body", async () => {
                const response = await studentApi.enrolments.enrolBodyRequest(
                    courseId,
                    "{bad",
                    plainText,
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Send the sign-out with the same header and body", async () => {
                const response = await studentApi.users.signOutBodyRequest(
                    "{bad",
                    plainText,
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });
        },
    );

    for (const row of partialTypeCases) {
        // B17 in known-issues.md: any Content-Type that contains `application/json` is accepted
        test.fail(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@api-contract"] },
            async ({ adminApi, cleanup }) => {
                await test.step("Send `POST /api/courses` with `{}` and the header from the table", async () => {
                    const response = await adminApi.courses.createCourseRequest(
                        {},
                        { headers: { "Content-Type": row.contentType } },
                    );
                    await cleanup.addCourseFrom(response);
                    expect(response.status()).toBe(415);
                    expect(await response.json()).toEqual({
                        error: messages.jsonRequired,
                    });
                });
            },
        );
    }
});
