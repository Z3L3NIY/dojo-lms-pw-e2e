// plan: specs/api-contract.plan.md
import type { APIResponse } from "@playwright/test";
import { createMarker, messages, namedQuiz } from "@data";
import { expect, test, type Api } from "@fixtures";
import { createOwnCourse } from "./own-course";

const read = async (response: APIResponse) => ({
    status: response.status(),
    body: (await response.json()) as unknown,
});

const readMarkCases = [
    {
        testId: "API-1835",
        title: "A read mark needs `done`",
        body: {},
        error: messages.doneRequired,
    },
    {
        testId: "API-1836",
        title: "`done` as a string is rejected",
        body: { done: "true" },
        error: messages.doneNotBoolean,
    },
];

const orderCases: {
    testId: string;
    title: string;
    send: (
        api: Api,
        courseId: string,
        chapterId: string,
    ) => Promise<APIResponse>;
    error: string;
}[] = [
    {
        testId: "API-1837",
        title: "Chapter `ids` must be a list",
        send: (api, courseId) =>
            api.chapters.reorderChaptersRequest(courseId, { ids: "a" }),
        error: messages.idsNotList,
    },
    {
        testId: "API-1838",
        title: "An exercise ID must be a string",
        send: (api, courseId, chapterId) =>
            api.exercises.reorderExercisesRequest(courseId, chapterId, {
                ids: [1],
            }),
        error: messages.firstIdNotText,
    },
];

test.describe("Validation messages", () => {
    for (const row of readMarkCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@api-contract"] },
            async ({
                studentApi,
                adminApi,
                registeredStudent,
                createSubmittedLesson,
            }) => {
                const own = await test.step("Create the own course", async () =>
                    createOwnCourse({
                        createSubmittedLesson,
                        adminApi,
                        registeredStudent,
                    }));

                const readLesson = async () =>
                    read(
                        await studentApi.chapters.getChapterRequest(
                            own.courseId,
                            own.chapterId,
                        ),
                    );

                const before =
                    await test.step("Read the lesson as the student", async () => {
                        const lesson = await readLesson();
                        expect(lesson.status).toBe(200);
                        expect(
                            (lesson.body as { read: unknown }).read,
                        ).toBeFalsy();
                        return lesson;
                    });

                await test.step("Send `POST H/progress` with the body from the table", async () => {
                    const response =
                        await studentApi.chapters.setProgressRequest(
                            own.courseId,
                            own.chapterId,
                            row.body,
                        );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Read the lesson again", async () => {
                    expect(await readLesson()).toEqual(before);
                });
            },
        );
    }

    for (const row of orderCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@api-contract"] },
            async ({ createCourse, adminApi }) => {
                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a course with two chapters and two quizzes", () =>
                        createCourse(
                            {
                                exercises: [
                                    namedQuiz("Перший квіз"),
                                    namedQuiz("Другий квіз"),
                                ],
                            },
                            { title: "Другий розділ" },
                        ));

                const readBoth = async () => ({
                    course: await read(
                        await adminApi.courses.getAdminCourseRequest(courseId),
                    ),
                    chapter: await read(
                        await adminApi.chapters.getAdminChapterRequest(
                            courseId,
                            chapterId,
                        ),
                    ),
                });

                const before =
                    await test.step("Read the course and the first chapter", async () => {
                        const state = await readBoth();
                        expect(state).toMatchObject({
                            course: {
                                status: 200,
                                body: { chapters: [{}, {}] },
                            },
                            chapter: {
                                status: 200,
                                body: { exercises: [{}, {}] },
                            },
                        });
                        return state;
                    });

                await test.step("Send the request from the table", async () => {
                    const response = await row.send(
                        adminApi,
                        courseId,
                        chapterId,
                    );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Read both again", async () => {
                    expect(await readBoth()).toEqual(before);
                });
            },
        );
    }

    test(
        "[API-1839] Two invalid fields give one error and nothing is saved",
        { tag: ["@api", "@api-contract"] },
        async ({ adminApi, cleanup }) => {
            const marker = createMarker();

            await test.step("Send `POST /api/courses` with two invalid fields", async () => {
                const response = await adminApi.courses.createCourseRequest({
                    title: "a",
                    published: "yes",
                    description: marker,
                });
                await cleanup.addCourseFrom(response);
                expect(response.status()).toBe(400);
                expect([
                    { error: messages.titleTooShort },
                    { error: messages.publishedNotBoolean },
                ]).toContainEqual(await response.json());
            });

            await test.step("Read all courses", async () => {
                const response =
                    await adminApi.courses.getAdminCoursesRequest();
                expect(response.status()).toBe(200);
                expect(await response.text()).not.toContain(marker);
            });
        },
    );
});
