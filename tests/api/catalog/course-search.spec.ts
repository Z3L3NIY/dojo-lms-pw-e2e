// plan: specs/catalog.plan.md
import { createCategory, createMarker } from "@data";
import { expect, test } from "@fixtures";
import { listedIds } from "./listed-ids";

test.describe("Course search in the API", () => {
    type SearchCase = {
        testId: string;
        title: string;
        courseA: (marker: string) => { title: string; description?: string };
        courseB: (marker: string) => { title: string; description?: string };
        query: (marker: string) => string;
    };

    const searchCases: SearchCase[] = [
        {
            testId: "API-1604",
            title: "Part of a Cyrillic title is found in another case",
            courseA: (m) => ({ title: `Курс ${m} Їжачок` }),
            courseB: (m) => ({ title: `Курс ${m} Борсук` }),
            query: (m) => `${m.toUpperCase()} ЇЖАЧОК`,
        },
        {
            testId: "API-1605",
            title: "Part of a description is found in another case",
            courseA: (m) => ({
                title: `A ${m}`,
                description: `Ґрунтовний опис ${m}`,
            }),
            courseB: (m) => ({
                title: `B ${m}`,
                description: `Інший опис ${m}`,
            }),
            query: (m) => `ҐРУНТОВНИЙ ОПИС ${m.toUpperCase()}`,
        },
        {
            testId: "API-1606",
            title: "Latin letters are found in another case",
            courseA: (m) => ({ title: `${m} Playwright` }),
            courseB: (m) => ({ title: `${m} Cypress` }),
            query: (m) => `${m.toUpperCase()} pLAYWRIGHT`,
        },
        {
            testId: "API-1607",
            title: "A percent sign is a normal character",
            courseA: (m) => ({ title: `${m} 100% практики` }),
            courseB: (m) => ({ title: `${m} 1000 практики` }),
            query: () => "%",
        },
        {
            testId: "API-1608",
            title: "An underscore is a normal character",
            courseA: (m) => ({ title: `${m} snake_case` }),
            courseB: (m) => ({ title: `${m} snakeXcase` }),
            query: () => "_",
        },
    ];

    for (const row of searchCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@catalog"] },
            async ({ createCustomCourse, guestApi }) => {
                const marker = createMarker();

                const [courseA, courseB] =
                    await test.step("Create courses A and B", () =>
                        Promise.all([
                            createCustomCourse(row.courseA(marker)),
                            createCustomCourse(row.courseB(marker)),
                        ]));

                await test.step("Send `GET /api/courses?q=<query>` with the query from the table", async () => {
                    const response = await guestApi.courses.getCoursesRequest(
                        row.query(marker),
                    );
                    expect(response.status()).toBe(200);
                    const ids = await listedIds(response);
                    expect(ids).toContain(courseA.courseId);
                    expect(ids).not.toContain(courseB.courseId);
                });
            },
        );
    }

    // Bug B14: the app searches for the spaces around the text too
    test.fail(
        "[API-1615] Spaces around the search text are ignored",
        { tag: ["@api", "@catalog"] },
        async ({ createCustomCourse, createCourse, guestApi }) => {
            const marker = createMarker();

            const [courseA, courseB] =
                await test.step("Create courses with and without the marker in the title", () =>
                    Promise.all([
                        createCustomCourse({ title: `Основи ${marker}` }),
                        createCourse(),
                    ]));

            await test.step("Send `GET /api/courses?q=<query>` with a space before and after `<m>`", async () => {
                const response = await guestApi.courses.getCoursesRequest(
                    ` ${marker} `,
                );
                expect(response.status()).toBe(200);
                const ids = await listedIds(response);
                expect(ids).toContain(courseA.courseId);
                expect(ids).not.toContain(courseB.courseId);
            });
        },
    );

    test(
        "[API-1609] A search without matches returns an empty list",
        { tag: ["@api", "@catalog"] },
        async ({ guestApi }) => {
            await test.step("Send `GET /api/courses?q=missing-<m>`", async () => {
                const response = await guestApi.courses.getCoursesRequest(
                    `missing-${createMarker()}`,
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual([]);
            });
        },
    );

    test(
        "[API-1610] The public list has no category filter",
        { tag: ["@api", "@catalog"] },
        async ({ createCustomCourse, guestApi }) => {
            const [courseA, courseB] =
                await test.step("Create two courses with their own categories", () =>
                    Promise.all([
                        createCustomCourse({ category: createCategory() }),
                        createCustomCourse({ category: createCategory() }),
                    ]));

            await test.step("Send `GET /api/courses?category=<A's category>`", async () => {
                const response = await guestApi.courses.getCoursesRequest([
                    ["category", courseA.data.category],
                ]);
                expect(response.status()).toBe(200);
                const ids = await listedIds(response);
                expect(ids).toContain(courseA.courseId);
                expect(ids).toContain(courseB.courseId);
            });
        },
    );

    // Bug B14: the app searches for the spaces instead of ignoring them
    test.fail(
        "[API-1619] A search with only spaces returns all courses",
        { tag: ["@api", "@catalog"] },
        async ({ createCourse, guestApi }) => {
            const [courseA, courseB] =
                await test.step("Create two courses", () =>
                    Promise.all([createCourse(), createCourse()]));

            await test.step("Send `GET /api/courses?q=<query>` with three spaces", async () => {
                const response =
                    await guestApi.courses.getCoursesRequest("   ");
                expect(response.status()).toBe(200);
                const ids = await listedIds(response);
                expect(ids).toContain(courseA.courseId);
                expect(ids).toContain(courseB.courseId);
            });
        },
    );
});
