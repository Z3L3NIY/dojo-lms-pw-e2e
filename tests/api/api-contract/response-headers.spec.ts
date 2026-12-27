// plan: specs/api-contract.plan.md
import type { APIResponse } from "@playwright/test";
import {
    createCourseData,
    createStudentCredentials,
    demoCourse,
    messages,
    textFile,
} from "@data";
import { expect, test } from "@fixtures";
import {
    createUnknownId,
    findScriptPath,
    maxBodySize,
    padToSize,
    readRoutes,
    securityHeaders,
    uncachedSecurityHeaders,
} from "./api-contract.data";

/** What the header checks look at. */
const answer = (response: APIResponse) => ({
    status: response.status(),
    headers: response.headers(),
});

/** The status, not cached, with the security headers. */
const uncached = (status: number) => ({
    status,
    headers: uncachedSecurityHeaders,
});

/** The status, with the security headers. */
const secured = (status: number) => ({ status, headers: securityHeaders });

const brokenEscape = "%E0%A4%A";

test.describe("Response headers", () => {
    test(
        "[API-1823] Successful reads are not cached and carry the security headers",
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
                await test.step(`Send ${route.name}`, async () => {
                    expect(
                        answer(await route.send(senders[route.sender], target)),
                    ).toMatchObject(uncached(200));
                });
            }
        },
    );

    test(
        "[API-1824] Responses to changes are not cached and carry the security headers",
        { tag: ["@api", "@api-contract"] },
        async ({ guestApi, adminApi, unregisteredStudent, cleanup }) => {
            const { email, password } = unregisteredStudent;
            const course = createCourseData({ published: false });

            await test.step("Sign up as a guest", async () => {
                const response =
                    await guestApi.users.signUpRequest(unregisteredStudent);
                await cleanup.addUserFrom(response);
                expect(answer(response)).toMatchObject(uncached(201));
            });

            await test.step("Sign out", async () => {
                expect(
                    answer(await guestApi.users.signOutRequest()),
                ).toMatchObject(uncached(200));
            });

            await test.step("Sign in again", async () => {
                expect(
                    answer(
                        await guestApi.users.signInRequest({ email, password }),
                    ),
                ).toMatchObject(uncached(200));
            });

            const courseId =
                await test.step("Create a draft course as the admin", async () => {
                    const response =
                        await adminApi.courses.createCourseRequest(course);
                    await cleanup.addCourseFrom(response);
                    expect(answer(response)).toMatchObject(uncached(201));
                    const { id } = (await response.json()) as { id: string };
                    return id;
                });

            await test.step("Publish the course with PATCH", async () => {
                expect(
                    answer(
                        await adminApi.courses.updateCourseRequest(courseId, {
                            ...course,
                            published: true,
                        }),
                    ),
                ).toMatchObject(uncached(200));
            });

            await test.step("Upload a file to the course", async () => {
                expect(
                    answer(
                        await adminApi.attachments.uploadAttachmentRequest(
                            courseId,
                            { file: textFile() },
                        ),
                    ),
                ).toMatchObject(uncached(201));
            });

            await test.step("Enrol as the student", async () => {
                expect(
                    answer(await guestApi.enrolments.enrolRequest(courseId)),
                ).toMatchObject(uncached(200));
            });

            await test.step("Delete the course as the admin", async () => {
                expect(
                    answer(
                        await adminApi.courses.deleteCourseRequest(courseId),
                    ),
                ).toMatchObject(uncached(200));
            });
        },
    );

    test(
        "[API-1825] Error responses are not cached and carry the security headers",
        { tag: ["@api", "@api-contract"] },
        async ({
            createCourse,
            adminApi,
            studentApi,
            guestApi,
            registeredStudent,
            cleanup,
        }) => {
            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a published course with one chapter", () =>
                    createCourse({}));

            const title = () => ({ title: createCourseData().title });
            const createCourseWith = async (
                body: unknown,
                headers: { Origin?: string; "Content-Type"?: string } = {},
            ) => {
                const response = await adminApi.courses.createCourseRequest(
                    body,
                    { headers },
                );
                await cleanup.addCourseFrom(response);
                return response;
            };

            const requests = [
                {
                    name: "`POST /api/courses` as the admin with `{}`",
                    status: 400,
                    send: () => createCourseWith({}),
                },
                {
                    name: "`GET /api/admin/courses` as a guest",
                    status: 401,
                    send: () => guestApi.courses.getAdminCoursesRequest(),
                },
                {
                    name: "`GET /api/admin/courses` as the student",
                    status: 403,
                    send: () => studentApi.courses.getAdminCoursesRequest(),
                },
                {
                    name: "`POST /api/courses` with a foreign `Origin`",
                    status: 403,
                    send: () =>
                        createCourseWith(title(), {
                            Origin: "http://evil.test",
                        }),
                },
                {
                    name: "`GET …/chapters/<chapterId>` as the student",
                    status: 403,
                    send: () =>
                        studentApi.chapters.getChapterRequest(
                            courseId,
                            chapterId,
                        ),
                },
                {
                    name: "`GET /api/courses/<unknownId>`",
                    status: 404,
                    send: () =>
                        guestApi.courses.getCourseRequest(createUnknownId()),
                },
                {
                    name: "`GET /api/nothing`",
                    status: 404,
                    send: () =>
                        guestApi.routes.sendRequest("GET", "/api/nothing"),
                },
                {
                    name: "the sign-up with the student's e-mail",
                    status: 409,
                    send: async () => {
                        const response = await guestApi.users.signUpRequest(
                            createStudentCredentials({
                                email: registeredStudent.email,
                            }),
                        );
                        await cleanup.addUserFrom(response);
                        return response;
                    },
                },
                {
                    name: "`POST /api/courses` with a body of 131073 bytes",
                    status: 413,
                    send: () =>
                        createCourseWith(padToSize(title(), maxBodySize + 1)),
                },
                {
                    name: "`POST /api/courses` with `Content-Type: text/plain`",
                    status: 415,
                    send: () =>
                        createCourseWith(title(), {
                            "Content-Type": "text/plain",
                        }),
                },
            ];

            for (const { name, status, send } of requests) {
                await test.step(`Send ${name}`, async () => {
                    expect(answer(await send())).toMatchObject(
                        uncached(status),
                    );
                });
            }
        },
    );

    test(
        "[API-1826] Pages, redirects, static files and the 404 page carry the security headers",
        { tag: ["@api", "@api-contract"] },
        async ({ guestApi, adminApi }) => {
            const noRedirects = { maxRedirects: 0 };
            const get = (path: string) =>
                guestApi.routes.sendRequest("GET", path, noRedirects);

            const pages = [
                {
                    path: "/courses",
                    status: 200,
                    send: () =>
                        guestApi.courses.getCatalogPageHtmlRequest(
                            [],
                            noRedirects,
                        ),
                },
                {
                    path: `/courses/${demoCourse.id}`,
                    status: 200,
                    send: () =>
                        guestApi.courses.getCoursePageHtmlRequest(
                            demoCourse.id,
                            noRedirects,
                        ),
                },
                { path: "/sign-in", status: 200, send: () => get("/sign-in") },
                { path: "/", status: 307, send: () => get("/") },
                {
                    path: "/dashboard",
                    status: 307,
                    send: () => get("/dashboard"),
                },
                {
                    path: "/no-such-page",
                    status: 404,
                    send: () => get("/no-such-page"),
                },
                {
                    path: "/code-runner.html",
                    status: 200,
                    send: () => get("/code-runner.html"),
                },
            ];

            for (const { path, status, send } of pages) {
                await test.step(`Send \`GET ${path}\``, async () => {
                    expect(answer(await send())).toMatchObject(secured(status));
                });
            }

            await test.step("Send `GET` for a script of `/sign-in`", async () => {
                const signInPage = await get("/sign-in");
                const script = findScriptPath(await signInPage.text());
                expect(answer(await get(script))).toMatchObject(secured(200));
            });

            await test.step("Send `GET /_next/static/nope.js`", async () => {
                expect(
                    answer(await get("/_next/static/nope.js")),
                ).toMatchObject(secured(404));
            });

            await test.step("Send `GET /admin/courses` as the admin", async () => {
                expect(
                    answer(
                        await adminApi.routes.sendRequest(
                            "GET",
                            "/admin/courses",
                            noRedirects,
                        ),
                    ),
                ).toMatchObject(secured(200));
            });
        },
    );

    test(
        "[API-1827] 405 and OPTIONS responses carry the security headers",
        { tag: ["@api", "@api-contract"] },
        async ({ guestApi }) => {
            await test.step("Send `PUT /api/courses`", async () => {
                expect(
                    answer(
                        await guestApi.routes.sendRequest(
                            "PUT",
                            "/api/courses",
                        ),
                    ),
                ).toMatchObject(secured(405));
            });

            await test.step("Send `OPTIONS /api/courses`", async () => {
                const response = await guestApi.routes.sendRequest(
                    "OPTIONS",
                    "/api/courses",
                );
                expect(response.headers()).toMatchObject(securityHeaders);
            });
        },
    );

    // B15 in known-issues.md: an incomplete percent escape gives 500 without the security headers
    test.fail(
        "[API-1830] An API address with a broken escape is rejected",
        { tag: ["@api", "@api-contract"] },
        async ({ guestApi }) => {
            await test.step("Send `GET /api/courses/%E0%A4%A`", async () => {
                const response =
                    await guestApi.courses.getCourseRequest(brokenEscape);
                expect(response.status()).toBe(400);
                expect(await response.json()).toEqual({
                    error: messages.invalidAddress,
                });
                expect(response.headers()).toMatchObject(securityHeaders);
            });
        },
    );

    // B15 in known-issues.md: an incomplete percent escape gives 500 without the security headers
    test.fail(
        "[API-1831] A page address with a broken escape is rejected",
        { tag: ["@api", "@api-contract"] },
        async ({ guestApi }) => {
            await test.step("Send `GET /courses/%E0%A4%A`", async () => {
                const response =
                    await guestApi.courses.getCoursePageHtmlRequest(
                        brokenEscape,
                    );
                expect(response.status()).toBe(400);
                expect(await response.text()).toContain(
                    messages.invalidAddress,
                );
                expect(response.headers()).toMatchObject(securityHeaders);
            });
        },
    );
});
