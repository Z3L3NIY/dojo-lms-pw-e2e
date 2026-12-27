// plan: specs/api-contract.plan.md
import type { APIResponse } from "@playwright/test";
import type { RequestOptions } from "@api";
import { demoCourse, messages } from "@data";
import { expect, test, type Api } from "@fixtures";
import {
    jsonRoutes,
    maxBodySize,
    padToSize,
    readDemoLesson,
} from "./api-contract.data";
import { createOwnCourse } from "./own-course";

const adminRoutes = jsonRoutes.filter(({ adminOnly }) => adminOnly);

const wrongSenderCases = [
    {
        testId: "API-1816",
        title: "Invalid fields don't show to the wrong sender",
        contentType: "application/json",
        body: "{}",
    },
    {
        testId: "API-1817",
        title: "Broken JSON doesn't show to the wrong sender",
        contentType: "application/json",
        body: "{bad",
    },
    {
        testId: "API-1818",
        title: "A wrong content type comes after access",
        contentType: "text/plain",
        body: "{}",
    },
    {
        testId: "API-1819",
        title: "An oversized body comes after access",
        contentType: "application/json",
        body: padToSize({}, maxBodySize + 1),
    },
];

const readMarkCases = [
    {
        testId: "API-1840",
        title: "Guest gets 401 for an invalid read mark",
        sender: "guest",
        status: 401,
        error: messages.signInRequired,
    },
    {
        testId: "API-1841",
        title: "Unenrolled student gets 403 for an invalid read mark",
        sender: "unenrolled",
        status: 403,
        error: messages.enrolFirst,
    },
] as const;

type DemoLesson = Awaited<ReturnType<typeof readDemoLesson>>;

/** The requests that read their body before they check access, about the demo course's first chapter. */
const lessonRequests: {
    name: string;
    send: (
        api: Api,
        lesson: DemoLesson,
        body: string,
        options?: RequestOptions,
    ) => Promise<APIResponse>;
}[] = [
    {
        name: "`POST …/progress`",
        send: (api, { chapterId }, body, options) =>
            api.chapters.setProgressRequest(
                demoCourse.id,
                chapterId,
                body,
                options,
            ),
    },
    {
        name: "`POST …/homework`",
        send: (api, { chapterId }, body, options) =>
            api.homework.submitHomeworkRequest(
                demoCourse.id,
                chapterId,
                body,
                options,
            ),
    },
    {
        name: "`POST …/exercises/<exerciseId>/attempt`",
        send: (api, { chapterId, exerciseId }, body, options) =>
            api.exercises.attemptExerciseRequest(
                demoCourse.id,
                chapterId,
                exerciseId,
                body,
                options,
            ),
    },
];

test.describe("Access is checked before the body", () => {
    for (const row of wrongSenderCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@api-contract"] },
            async ({
                adminApi,
                guestApi,
                registeredStudent,
                createSubmittedLesson,
                signUpAnotherStudent,
                cleanup,
            }) => {
                const { own, outsider } =
                    await test.step("Create the own course and a new student", async () => ({
                        own: await createOwnCourse({
                            createSubmittedLesson,
                            adminApi,
                            registeredStudent,
                        }),
                        outsider: await signUpAnotherStudent(),
                    }));

                const readCourse = async () => {
                    const response =
                        await adminApi.courses.getAdminCourseRequest(
                            own.courseId,
                        );
                    return {
                        status: response.status(),
                        body: (await response.json()) as unknown,
                    };
                };

                const before = await test.step("Read the course", readCourse);

                const senders = [
                    {
                        name: "a new student",
                        api: outsider.api,
                        status: 403,
                        error: messages.adminRightsRequired,
                    },
                    {
                        name: "a guest",
                        api: guestApi,
                        status: 401,
                        error: messages.signInRequired,
                    },
                ];

                for (const sender of senders) {
                    for (const route of adminRoutes) {
                        await test.step(`Send ${route.name} as ${sender.name}`, async () => {
                            const response = await route.send(
                                sender.api,
                                own,
                                row.body,
                                {
                                    headers: {
                                        "Content-Type": row.contentType,
                                    },
                                },
                                cleanup,
                            );
                            expect(response.status()).toBe(sender.status);
                            expect(await response.json()).toEqual({
                                error: sender.error,
                            });
                        });
                    }
                }

                await test.step("Read the course again as the admin", async () => {
                    const after = await readCourse();
                    expect(after.status).toBe(200);
                    expect(after).toEqual(before);
                });
            },
        );
    }

    test(
        "[API-1820] Progress, homework and attempts check the content type before the session",
        { tag: ["@api", "@api-contract"] },
        async ({ adminApi, guestApi }) => {
            const lesson =
                await test.step("Read the demo course's first chapter", () =>
                    readDemoLesson(adminApi));

            const options = { headers: { "Content-Type": "text/plain" } };

            for (const { name, send } of lessonRequests) {
                await test.step(`Send ${name} as a guest`, async () => {
                    const response = await send(
                        guestApi,
                        lesson,
                        "{}",
                        options,
                    );
                    expect(response.status()).toBe(415);
                    expect(await response.json()).toEqual({
                        error: messages.jsonRequired,
                    });
                });
            }
        },
    );

    test(
        "[API-1821] An unenrolled student gets 403 for invalid homework and answers",
        { tag: ["@api", "@api-contract"] },
        async ({
            adminApi,
            registeredStudent,
            createSubmittedLesson,
            signUpAnotherStudent,
        }) => {
            const { own, outsider } =
                await test.step("Create the own course and a student who isn't enrolled", async () => ({
                    own: await createOwnCourse({
                        createSubmittedLesson,
                        adminApi,
                        registeredStudent,
                    }),
                    outsider: await signUpAnotherStudent(),
                }));

            await test.step("Send homework with a number as the content", async () => {
                const response =
                    await outsider.api.homework.submitHomeworkRequest(
                        own.courseId,
                        own.chapterId,
                        { content: 1 },
                    );
                expect(response.status()).toBe(403);
                expect(await response.json()).toEqual({
                    error: messages.enrolFirst,
                });
            });

            await test.step("Send an attempt with a text answer", async () => {
                const response =
                    await outsider.api.exercises.attemptExerciseRequest(
                        own.courseId,
                        own.chapterId,
                        own.quizId,
                        { answer: "x" },
                    );
                expect(response.status()).toBe(403);
                expect(await response.json()).toEqual({
                    error: messages.enrolFirst,
                });
            });
        },
    );

    test(
        "[API-1822] An upload is refused before its body is read",
        { tag: ["@api", "@api-contract"] },
        async ({ createCourse, studentApi, guestApi }) => {
            const { courseId } =
                await test.step("Create a published course", () =>
                    createCourse());

            const options = { headers: { "Content-Type": "text/plain" } };

            await test.step("Send the upload as a new student", async () => {
                const response =
                    await studentApi.attachments.uploadAttachmentBodyRequest(
                        courseId,
                        "x",
                        options,
                    );
                expect(response.status()).toBe(403);
                expect(await response.json()).toEqual({
                    error: messages.adminRightsRequired,
                });
            });

            await test.step("Send the same request as a guest", async () => {
                const response =
                    await guestApi.attachments.uploadAttachmentBodyRequest(
                        courseId,
                        "x",
                        options,
                    );
                expect(response.status()).toBe(401);
                expect(await response.json()).toEqual({
                    error: messages.signInRequired,
                });
            });
        },
    );

    for (const row of readMarkCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@api-contract"] },
            async ({
                adminApi,
                guestApi,
                registeredStudent,
                createSubmittedLesson,
                signUpAnotherStudent,
            }) => {
                const { own, outsider } =
                    await test.step("Create the own course and a student who isn't enrolled", async () => ({
                        own: await createOwnCourse({
                            createSubmittedLesson,
                            adminApi,
                            registeredStudent,
                        }),
                        outsider: await signUpAnotherStudent(),
                    }));

                const senders = { guest: guestApi, unenrolled: outsider.api };

                // B16 in known-issues.md: `progress` checks `done` before the session and access.
                // Declared after the setup, so that a broken setup still fails the test
                test.fail();

                await test.step("Send `POST H/progress` with a text as `done`", async () => {
                    const response = await senders[
                        row.sender
                    ].chapters.setProgressRequest(own.courseId, own.chapterId, {
                        done: "yes",
                    });
                    expect(response.status()).toBe(row.status);
                    expect(await response.json()).toEqual({ error: row.error });
                });
            },
        );
    }

    test(
        "[API-1842] Progress, homework and attempts check size and JSON before the session",
        { tag: ["@api", "@api-contract"] },
        async ({ adminApi, guestApi }) => {
            const lesson =
                await test.step("Read the demo course's first chapter", () =>
                    readDemoLesson(adminApi));

            const bodies = [
                {
                    name: "broken JSON",
                    body: "{bad",
                    status: 400,
                    error: messages.invalidJson,
                },
                {
                    name: "131073 bytes",
                    body: padToSize({}, maxBodySize + 1),
                    status: 413,
                    error: messages.requestTooLarge,
                },
            ];

            for (const { name: bodyName, body, status, error } of bodies) {
                for (const { name, send } of lessonRequests) {
                    await test.step(`Send ${name} with ${bodyName} as a guest`, async () => {
                        const response = await send(guestApi, lesson, body);
                        expect(response.status()).toBe(status);
                        expect(await response.json()).toEqual({ error });
                    });
                }
            }
        },
    );
});
