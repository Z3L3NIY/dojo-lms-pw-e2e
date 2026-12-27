// plan: specs/admin-courses.plan.md
import type { CourseData } from "@api";
import { messages } from "@data";
import { expect, test } from "@fixtures";

/** The valid body of a course; `marker` makes it unique. */
const baseBody = (marker: string) => ({
    title: `QA ${marker}`,
    description: marker,
    category: marker,
    published: true,
});

type Body = ReturnType<typeof baseBody>;

test.describe("Course field validation", () => {
    const invalidCases: {
        testId: string;
        title: string;
        change: (body: Body) => unknown;
        error: string;
    }[] = [
        {
            testId: "API-0503",
            title: "A course needs a title",
            change: (body) => ({ ...body, title: undefined }),
            error: messages.titleRequired,
        },
        {
            testId: "API-0504",
            title: "A title of 1 character is rejected",
            change: (body) => ({ ...body, title: "a" }),
            error: messages.titleTooShort,
        },
        {
            testId: "API-0505",
            title: "Spaces around the title don't count",
            change: (body) => ({ ...body, title: "   a   " }),
            error: messages.titleTooShort,
        },
        {
            testId: "API-0506",
            title: "A title over 180 characters is rejected",
            change: (body) => ({
                ...body,
                title: body.title.padEnd(181, "a"),
            }),
            error: messages.titleTooLong,
        },
        {
            testId: "API-0507",
            title: "A description over 10000 is rejected",
            change: (body) => ({
                ...body,
                description: body.description.padEnd(10001, "a"),
            }),
            error: messages.descriptionTooLong,
        },
        {
            testId: "API-0508",
            title: "A category over 80 characters is rejected",
            change: (body) => ({
                ...body,
                category: body.category.padEnd(81, "a"),
            }),
            error: messages.categoryTooLong,
        },
        {
            testId: "API-0509",
            title: "A title that isn't a string is rejected",
            change: (body) => ({ ...body, title: 5 }),
            error: messages.titleNotText,
        },
        {
            testId: "API-0510",
            title: "A description of `null` is rejected",
            change: (body) => ({ ...body, description: null }),
            error: messages.descriptionNotText,
        },
        {
            testId: "API-0511",
            title: "A category that isn't a string is rejected",
            change: (body) => ({ ...body, category: 7 }),
            error: messages.categoryNotText,
        },
        {
            testId: "API-0512",
            title: "`published` must be a boolean",
            change: (body) => ({ ...body, published: "true" }),
            error: messages.publishedNotBoolean,
        },
        {
            testId: "API-0513",
            title: "A body that isn't an object is rejected",
            change: (body) => [body],
            error: messages.bodyNotObject,
        },
    ];

    for (const row of invalidCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@admin-courses"] },
            async ({ createCustomCourse, adminApi, cleanup }) => {
                const marker = crypto.randomUUID();
                const body = row.change(baseBody(marker));

                const { courseId } =
                    await test.step("Create a draft course", () =>
                        createCustomCourse({ published: false }));

                const before =
                    await test.step("Read `GET /api/admin/courses/<courseId>`", async () => {
                        const response =
                            await adminApi.courses.getAdminCourseRequest(
                                courseId,
                            );
                        expect(response.status()).toBe(200);
                        return response.json();
                    });

                await test.step("Send `POST /api/courses` with the row's body", async () => {
                    const response =
                        await adminApi.courses.createCourseRequest(body);
                    // A course that the app creates by mistake
                    await cleanup.addCourseFrom(response);
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Send `PATCH /api/courses/<courseId>` with the same body", async () => {
                    const response = await adminApi.courses.updateCourseRequest(
                        courseId,
                        body,
                    );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Read `GET /api/admin/courses/<courseId>` and `GET /api/admin/courses`", async () => {
                    const course =
                        await adminApi.courses.getAdminCourseRequest(courseId);
                    expect(course.status()).toBe(200);
                    expect(await course.json()).toEqual(before);

                    const list =
                        await adminApi.courses.getAdminCoursesRequest();
                    expect(list.status()).toBe(200);
                    expect(await list.text()).not.toContain(marker);
                });
            },
        );
    }

    const limitCases: {
        testId: string;
        title: string;
        values: () => {
            sent: Required<Omit<CourseData, "published">>;
            stored: Required<Omit<CourseData, "published">>;
        };
    }[] = [
        {
            testId: "API-0514",
            title: "The shortest values are accepted",
            values: () => ({
                sent: { title: "  Яя  ", description: "", category: "" },
                stored: { title: "Яя", description: "", category: "" },
            }),
        },
        {
            testId: "API-0515",
            title: "The longest values are accepted",
            values: () => {
                const title = `QA ${crypto.randomUUID()}`.padEnd(180, "a");
                const description = ` ${"d".repeat(9998)} `;
                const category = crypto.randomUUID().padEnd(80, "c");
                return {
                    sent: {
                        title: `  ${title}  `,
                        description,
                        category: `  ${category}  `,
                    },
                    stored: { title, description, category },
                };
            },
        },
    ];

    for (const row of limitCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@admin-courses"] },
            async ({ adminApi, cleanup }) => {
                const { sent, stored } = row.values();

                const courseId =
                    await test.step("Send `POST /api/courses` with the row's `title`, `description`, `category` and `published: false`", async () => {
                        const response =
                            await adminApi.courses.createCourseRequest({
                                ...sent,
                                published: false,
                            });
                        await cleanup.addCourseFrom(response);
                        expect(response.status()).toBe(201);
                        const { id } = (await response.json()) as {
                            id: string;
                        };
                        return id;
                    });

                await test.step("Read `GET /api/admin/courses/<courseId>`", async () => {
                    const response =
                        await adminApi.courses.getAdminCourseRequest(courseId);
                    expect(response.status()).toBe(200);
                    expect((await response.json()).course).toMatchObject(
                        stored,
                    );
                });
            },
        );
    }
});
