// plan: specs/catalog.plan.md
import type { CatalogQuery } from "@api";
import { createCategory, createMarker } from "@data";
import { expect, test } from "@fixtures";
import { listedIds } from "./listed-ids";

/** What the queries are built of. */
type Filters = {
    textA: string;
    textB: string;
    categoryA: string;
    categoryB: string;
};

const createFilters = (): Filters => ({
    textA: createMarker(),
    textB: createMarker(),
    categoryA: createCategory(),
    categoryB: createCategory(),
});

test.describe("Repeated catalog parameters", () => {
    type PageCase = {
        testId: string;
        title: string;
        query: (filters: Filters) => CatalogQuery;
        listed: ("A" | "B")[];
        notListed: ("A" | "B")[];
    };

    const pageCases: PageCase[] = [
        {
            testId: "API-1611",
            title: "A repeated category counts only once",
            query: ({ categoryA, categoryB }) => [
                ["category", categoryA],
                ["category", categoryB],
            ],
            listed: ["A"],
            notListed: ["B"],
        },
        {
            testId: "API-1612",
            title: "A repeated search text counts only once",
            query: ({ textA, textB }) => [
                ["q", textA],
                ["q", textB],
            ],
            listed: ["A"],
            notListed: ["B"],
        },
        {
            testId: "API-1613",
            title: "An empty first category means all categories",
            query: ({ categoryB }) => [
                ["category", ""],
                ["category", categoryB],
            ],
            listed: ["A", "B"],
            notListed: [],
        },
    ];

    for (const row of pageCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@catalog"] },
            async ({ createCustomCourse, guestApi }) => {
                const filters = createFilters();

                const [courseA, courseB] =
                    await test.step("Create courses A and B", () =>
                        Promise.all([
                            createCustomCourse({
                                category: filters.categoryA,
                                description: filters.textA,
                            }),
                            createCustomCourse({
                                category: filters.categoryB,
                                description: filters.textB,
                            }),
                        ]));

                const titles = { A: courseA.title, B: courseB.title };

                await test.step("Request `GET /courses?<query>` with the query from the table", async () => {
                    const response =
                        await guestApi.courses.getCatalogPageHtmlRequest(
                            row.query(filters),
                        );
                    expect(response.status()).toBe(200);
                    const html = await response.text();
                    expect(
                        row.listed.filter((key) => !html.includes(titles[key])),
                    ).toEqual([]);
                    expect(
                        row.notListed.filter((key) =>
                            html.includes(titles[key]),
                        ),
                    ).toEqual([]);
                });
            },
        );
    }

    test(
        "[API-1614] The public list uses the first value of a repeated `q`",
        { tag: ["@api", "@catalog"] },
        async ({ createCustomCourse, guestApi }) => {
            const { textA, textB } = createFilters();

            const [courseA, courseB] =
                await test.step("Create courses A and B", () =>
                    Promise.all([
                        createCustomCourse({ description: textA }),
                        createCustomCourse({ description: textB }),
                    ]));

            await test.step("Send `GET /api/courses?q=<m1>&q=<m2>`", async () => {
                const response = await guestApi.courses.getCoursesRequest([
                    ["q", textA],
                    ["q", textB],
                ]);
                expect(response.status()).toBe(200);
                const ids = await listedIds(response);
                expect(ids).toContain(courseA.courseId);
                expect(ids).not.toContain(courseB.courseId);
            });
        },
    );
});
