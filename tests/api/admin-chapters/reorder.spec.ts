// plan: specs/admin-chapters.plan.md
import { messages, namedQuiz } from "@data";
import { expect, test, type Api } from "@fixtures";

type Ids = {
    courseId: string;
    c1: string;
    c2: string;
    c3: string;
    e1: string;
    e2: string;
    e3: string;
    unknown: string;
};

const senders = {
    chapters: (api: Api, { courseId }: Ids, body: unknown) =>
        api.chapters.reorderChaptersRequest(courseId, body),
    exercises: (api: Api, { courseId, c1 }: Ids, body: unknown) =>
        api.exercises.reorderExercisesRequest(courseId, c1, body),
};

/** The course and its first chapter as the admin reads them, with the order of their items. */
const readOrder = async (api: Api, { courseId, c1 }: Ids) => {
    const course = await api.courses.getAdminCourseRequest(courseId);
    const chapter = await api.chapters.getAdminChapterRequest(courseId, c1);
    return {
        course: {
            status: course.status(),
            body: (await course.json()) as { chapters: { id: string }[] },
        },
        chapter: {
            status: chapter.status(),
            body: (await chapter.json()) as { exercises: { id: string }[] },
        },
    };
};

test.describe("Reordering through the API", () => {
    const rejectedCases: {
        testId: string;
        title: string;
        endpoint: keyof typeof senders;
        body: (ids: Ids) => unknown;
        error: string;
    }[] = [
        {
            testId: "API-1303",
            title: "Chapter order without one chapter",
            endpoint: "chapters",
            body: ({ c1, c2 }) => ({ ids: [c2, c1] }),
            error: messages.incompleteOrder,
        },
        {
            testId: "API-1304",
            title: "Chapter order with a repeated chapter",
            endpoint: "chapters",
            body: ({ c1, c2 }) => ({ ids: [c2, c2, c1] }),
            error: messages.incompleteOrder,
        },
        {
            testId: "API-1305",
            title: "Chapter order with an unknown ID",
            endpoint: "chapters",
            body: ({ c2, c3, unknown }) => ({ ids: [c3, c2, unknown] }),
            error: messages.incompleteOrder,
        },
        {
            testId: "API-1306",
            title: "Chapter order with one ID too many",
            endpoint: "chapters",
            body: ({ c1, c2, c3, unknown }) => ({
                ids: [c3, c2, c1, unknown],
            }),
            error: messages.incompleteOrder,
        },
        {
            testId: "API-1307",
            title: "Exercise order without one exercise",
            endpoint: "exercises",
            body: ({ e1, e2 }) => ({ ids: [e2, e1] }),
            error: messages.incompleteOrder,
        },
        {
            testId: "API-1308",
            title: "Exercise order with a repeated exercise",
            endpoint: "exercises",
            body: ({ e1, e2 }) => ({ ids: [e2, e2, e1] }),
            error: messages.incompleteOrder,
        },
        {
            testId: "API-1309",
            title: "Exercise order with an unknown ID",
            endpoint: "exercises",
            body: ({ e2, e3, unknown }) => ({ ids: [e3, e2, unknown] }),
            error: messages.incompleteOrder,
        },
        {
            testId: "API-1310",
            title: "An order request needs the list of IDs",
            endpoint: "chapters",
            body: () => ({}),
            error: messages.idsRequired,
        },
    ];

    for (const row of rejectedCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@admin-chapters"] },
            async ({ createCourse, adminApi }) => {
                const ids =
                    await test.step("Create a course with three chapters and three quizzes", async () => {
                        const {
                            courseId,
                            chapters: [first, second, third],
                        } = await createCourse(
                            {
                                exercises: [
                                    namedQuiz("Квіз один"),
                                    namedQuiz("Квіз два"),
                                    namedQuiz("Квіз три"),
                                ],
                            },
                            { title: "Другий розділ" },
                            { title: "Третій розділ" },
                        );
                        const [e1, e2, e3] = first.exercises.map(
                            ({ id }) => id,
                        ) as [string, string, string];
                        return {
                            courseId,
                            c1: first.chapterId,
                            c2: second.chapterId,
                            c3: third.chapterId,
                            e1,
                            e2,
                            e3,
                            unknown: crypto.randomUUID(),
                        };
                    });

                const before = await test.step("Read `<order>`", async () => {
                    const order = await readOrder(adminApi, ids);
                    expect(order).toMatchObject({
                        course: {
                            status: 200,
                            body: {
                                chapters: [
                                    { id: ids.c1 },
                                    { id: ids.c2 },
                                    { id: ids.c3 },
                                ],
                            },
                        },
                        chapter: {
                            status: 200,
                            body: {
                                exercises: [
                                    { id: ids.e1 },
                                    { id: ids.e2 },
                                    { id: ids.e3 },
                                ],
                            },
                        },
                    });
                    return order;
                });

                await test.step("Send the row's body to the row's endpoint", async () => {
                    const response = await senders[row.endpoint](
                        adminApi,
                        ids,
                        row.body(ids),
                    );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Read `<order>`", async () => {
                    expect(await readOrder(adminApi, ids)).toEqual(before);
                });
            },
        );
    }
});
