// plan: specs/catalog.plan.md
import { createCategory, createMarker, messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Public course list and details", () => {
    test(
        "[API-1601] A guest reads a published course in the public list",
        { tag: ["@api", "@catalog"] },
        async ({ createCustomCourse, guestApi }) => {
            const course =
                await test.step("Create a course with a published and a draft chapter", () =>
                    createCustomCourse(
                        {
                            description: `Опис курсу ${createMarker()}`,
                            category: createCategory(),
                        },
                        { title: "Перший" },
                        { title: "Чернетка розділу", published: false },
                    ));

            await test.step("Send `GET /api/courses`", async () => {
                const response = await guestApi.courses.getCoursesRequest([]);
                expect(response.status()).toBe(200);
                expect(await response.json()).toContainEqual(
                    expect.objectContaining({
                        id: course.courseId,
                        title: course.title,
                        description: course.data.description,
                        category: course.data.category,
                        published: 1,
                        chapter_count: 1,
                    }),
                );
            });
        },
    );

    test(
        "[API-1602] A guest reads a published course's details and chapter titles",
        { tag: ["@api", "@catalog"] },
        async ({ createCustomCourse, guestApi }) => {
            const course =
                await test.step("Create a course with two published chapters", () =>
                    createCustomCourse(
                        {
                            description: `Опис курсу ${createMarker()}`,
                            category: createCategory(),
                        },
                        { title: "Перший" },
                        { title: "Другий" },
                    ));

            await test.step("Send `GET /api/courses/<courseId>`", async () => {
                const response = await guestApi.courses.getCourseRequest(
                    course.courseId,
                );
                expect(response.status()).toBe(200);
                const body = await response.json();
                expect(body.course).toMatchObject({
                    id: course.courseId,
                    title: course.title,
                    description: course.data.description,
                    category: course.data.category,
                    published: 1,
                });
                expect(body.chapters).toStrictEqual(
                    course.chapters.map(({ chapterId, title }) => ({
                        id: chapterId,
                        title,
                    })),
                );
            });
        },
    );

    test(
        "[API-1603] An unknown course has no public details",
        { tag: ["@api", "@catalog"] },
        async ({ guestApi }) => {
            await test.step("Send `GET /api/courses/<a new random UUID>`", async () => {
                const response = await guestApi.courses.getCourseRequest(
                    crypto.randomUUID(),
                );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.courseNotFound,
                });
            });
        },
    );

    const accessCases = [
        {
            testId: "API-1616",
            title: "A guest has no access to the lessons",
            sender: "guestApi",
            setup: "createCourse",
            enrolled: false,
        },
        {
            testId: "API-1617",
            title: "An enrolled student has access to the lessons",
            sender: "studentApi",
            setup: "createEnrolledCourse",
            enrolled: true,
        },
        {
            testId: "API-1618",
            title: "An admin has access to the lessons without enrolment",
            sender: "adminApi",
            setup: "createCourse",
            enrolled: true,
        },
    ] as const;

    for (const row of accessCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@catalog"] },
            async ({
                createCourse,
                createEnrolledCourse,
                guestApi,
                studentApi,
                adminApi,
            }) => {
                const setups = { createCourse, createEnrolledCourse };
                const senders = { guestApi, studentApi, adminApi };

                const course =
                    await test.step("Create a published course", () =>
                        setups[row.setup]());

                await test.step("Send `GET /api/courses/<courseId>` as the sender from the table", async () => {
                    const response = await senders[
                        row.sender
                    ].courses.getCourseRequest(course.courseId);
                    expect(response.status()).toBe(200);
                    expect(await response.json()).toHaveProperty(
                        "enrolled",
                        row.enrolled,
                    );
                });
            },
        );
    }
});
