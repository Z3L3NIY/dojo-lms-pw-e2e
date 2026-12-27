// plan: specs/api-contract.plan.md
import type { APIResponse } from "@playwright/test";
import type { RequestOptions } from "@api";
import { textFile } from "@data";
import { expect, test } from "@fixtures";
import { createUnknownId, readRoutes } from "./api-contract.data";

/** The headers that HEAD must share with GET. */
const contentHeaders = (response: APIResponse) => ({
    type: response.headers()["content-type"],
    disposition: response.headers()["content-disposition"],
});

test.describe("Health check and HEAD", () => {
    test(
        "[API-1832] The health check answers without a session",
        { tag: ["@api", "@api-contract"] },
        async ({ guestApi }) => {
            await test.step("Send `GET /api/health` as a guest", async () => {
                const response = await guestApi.routes.getHealthRequest();
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ status: "ok" });
                expect(response.headers()["set-cookie"]).toBeUndefined();
            });

            await test.step("Send it with an invalid session cookie", async () => {
                const response = await guestApi.routes.getHealthRequest({
                    headers: { Cookie: "dojo_session=invalid" },
                });
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ status: "ok" });
            });
        },
    );

    test(
        "[API-1833] HEAD answers like GET on every read route, without a body",
        { tag: ["@api", "@api-contract"] },
        async ({
            createEnrolledFileLesson,
            guestApi,
            adminApi,
            studentApi,
        }) => {
            const target =
                await test.step("Create a course with a file and an enrolled student", async () => {
                    const {
                        fileIds: [fileId],
                        ...lesson
                    } = await createEnrolledFileLesson(textFile());
                    return { ...lesson, fileId };
                });

            const senders = { guestApi, adminApi, studentApi };

            for (const route of readRoutes) {
                await test.step(`Send GET and HEAD: ${route.name}`, async () => {
                    const api = senders[route.sender];
                    const get = await route.send(api, target);
                    const head = await route.send(api, target, {
                        asHead: true,
                    });
                    expect(get.status()).toBe(200);
                    expect(head.status()).toBe(200);
                    expect(await head.text()).toBe("");
                    expect(contentHeaders(head)).toEqual(contentHeaders(get));
                });
            }
        },
    );

    test(
        "[API-1834] HEAD returns the same error code as GET, without a body",
        { tag: ["@api", "@api-contract"] },
        async ({ createCourse, guestApi, studentApi, adminApi }) => {
            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a published course with one chapter", () =>
                    createCourse({}));

            const unknownId = createUnknownId();

            const requests = [
                {
                    name: "`/api/admin/courses` as a guest",
                    status: 401,
                    send: (options?: RequestOptions) =>
                        guestApi.courses.getAdminCoursesRequest(options),
                },
                {
                    name: "`/api/admin/courses` as the student",
                    status: 403,
                    send: (options?: RequestOptions) =>
                        studentApi.courses.getAdminCoursesRequest(options),
                },
                {
                    name: "`…/chapters/<chapterId>` as a guest",
                    status: 401,
                    send: (options?: RequestOptions) =>
                        guestApi.chapters.getChapterRequest(
                            courseId,
                            chapterId,
                            options,
                        ),
                },
                {
                    name: "`…/chapters/<chapterId>` as the student",
                    status: 403,
                    send: (options?: RequestOptions) =>
                        studentApi.chapters.getChapterRequest(
                            courseId,
                            chapterId,
                            options,
                        ),
                },
                {
                    name: "`/api/courses/<unknownId>`",
                    status: 404,
                    send: (options?: RequestOptions) =>
                        guestApi.courses.getCourseRequest(unknownId, options),
                },
                {
                    name: "`…/attachments/<unknownId>` as the admin",
                    status: 404,
                    send: (options?: RequestOptions) =>
                        adminApi.attachments.downloadAttachmentRequest(
                            courseId,
                            unknownId,
                            options,
                        ),
                },
                {
                    name: "`/api/auth/sign-in`",
                    status: 404,
                    send: (options?: RequestOptions) =>
                        guestApi.routes.sendRequest(
                            "GET",
                            "/api/auth/sign-in",
                            options,
                        ),
                },
            ];

            for (const { name, status, send } of requests) {
                await test.step(`Send GET and HEAD ${name}`, async () => {
                    const get = await send();
                    const head = await send({ asHead: true });
                    expect(get.status()).toBe(status);
                    expect(head.status()).toBe(status);
                    expect(await head.text()).toBe("");
                });
            }
        },
    );
});
