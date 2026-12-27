// plan: specs/api-contract.plan.md
import type { APIResponse } from "@playwright/test";
import { messages } from "@data";
import { expect, test, type Api } from "@fixtures";
import { createUnknownId, quizBody } from "./api-contract.data";

const answer = async (response: APIResponse) => ({
    status: response.status(),
    body: (await response.json()) as unknown,
    contentType: response.headers()["content-type"],
});

const routeNotFound = {
    status: 404,
    body: { error: messages.routeNotFound },
    contentType: "application/json",
};

type Target = { courseId: string; chapterId: string; unknownId: string };

const unknownIdCases: {
    testId: string;
    title: string;
    send: (api: Api, target: Target) => Promise<APIResponse>;
    error: string;
}[] = [
    {
        testId: "API-1812",
        title: "Unknown course can't be enrolled in",
        send: (api, { unknownId }) => api.enrolments.enrolRequest(unknownId),
        error: messages.courseNotFound,
    },
    {
        testId: "API-1813",
        title: "Unknown chapter can't be read",
        send: (api, { courseId, unknownId }) =>
            api.chapters.getAdminChapterRequest(courseId, unknownId),
        error: messages.chapterNotFound,
    },
    {
        testId: "API-1814",
        title: "Unknown exercise can't be replaced",
        send: (api, { courseId, chapterId, unknownId }) =>
            api.exercises.updateExerciseRequest(
                courseId,
                chapterId,
                unknownId,
                quizBody,
            ),
        error: messages.exerciseNotFound,
    },
];

test.describe("Unknown routes, methods and IDs", () => {
    test(
        "[API-1810] A method that a route doesn't support answers 404",
        { tag: ["@api", "@api-contract"] },
        async ({ createCourse, adminApi }) => {
            const { courseId } =
                await test.step("Create a published course", () =>
                    createCourse());

            const requests = [
                ["PATCH", "/api/courses"],
                ["DELETE", "/api/courses"],
                ["POST", `/api/courses/${courseId}`],
                ["GET", "/api/auth/sign-in"],
                ["POST", "/api/health"],
            ] as const;

            for (const [method, path] of requests) {
                await test.step(`Send \`${method} ${path}\` as the admin`, async () => {
                    const response = await adminApi.routes.sendRequest(
                        method,
                        path,
                    );
                    expect(await answer(response)).toEqual(routeNotFound);
                });
            }
        },
    );

    test(
        "[API-1811] An unknown route answers 404",
        { tag: ["@api", "@api-contract"] },
        async ({ guestApi }) => {
            for (const method of ["GET", "POST", "PATCH", "DELETE"] as const) {
                await test.step(`Send \`${method} /api/nothing\` as a guest`, async () => {
                    const response = await guestApi.routes.sendRequest(
                        method,
                        "/api/nothing",
                    );
                    expect(await answer(response)).toEqual(routeNotFound);
                });
            }
        },
    );

    for (const row of unknownIdCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@api-contract"] },
            async ({ createCourse, adminApi }) => {
                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a published course with one chapter", () =>
                        createCourse({}));

                await test.step("Send the request from the table as the admin", async () => {
                    const response = await row.send(adminApi, {
                        courseId,
                        chapterId,
                        unknownId: createUnknownId(),
                    });
                    expect(response.status()).toBe(404);
                    expect(await response.json()).toEqual({ error: row.error });
                });
            },
        );
    }

    test(
        "[API-1815] PUT answers 405 with an empty body",
        { tag: ["@api", "@api-contract"] },
        async ({ guestApi }) => {
            const paths = ["/api/courses", "/api/health", "/api/nothing"];

            for (const path of paths) {
                await test.step(`Send \`PUT ${path}\` without \`Origin\``, async () => {
                    const response = await guestApi.routes.sendRequest(
                        "PUT",
                        path,
                    );
                    expect(response.status()).toBe(405);
                    expect(await response.text()).toBe("");
                    expect(response.headers().allow).toBeUndefined();
                });
            }
        },
    );
});
