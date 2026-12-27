// plan: specs/admin-courses.plan.md
import { createCategory, messages, quizExercise, sumExercise } from "@data";
import { expect, test, type Api } from "@fixtures";

const chapter = {
    title: "Перший",
    notes: "Notes",
    video_url: "https://video.example.test/a.mp4",
    homework: "Завдання",
};

test.describe("Admin reads", () => {
    test(
        "[API-0516] The admin reads courses and chapters with drafts and quiz answers",
        { tag: ["@api", "@admin-courses"] },
        async ({ createCustomCourse, adminApi }) => {
            const { published, draft } =
                await test.step("Create a published and a draft course", async () => {
                    const published = await createCustomCourse({
                        category: createCategory(),
                    });
                    const draft = await createCustomCourse(
                        { category: createCategory(), published: false },
                        {
                            ...chapter,
                            exercises: [quizExercise, sumExercise],
                        },
                        { title: "Чернетка розділу", published: false },
                    );
                    return { published, draft };
                });

            const draftFields = {
                title: draft.title,
                description: draft.data.description,
                category: draft.data.category,
                published: 0,
            };

            await test.step("Send `GET /api/admin/courses`", async () => {
                const response =
                    await adminApi.courses.getAdminCoursesRequest();
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual(
                    expect.arrayContaining([
                        expect.objectContaining({
                            id: published.courseId,
                            published: 1,
                        }),
                        expect.objectContaining({
                            id: draft.courseId,
                            ...draftFields,
                        }),
                    ]),
                );
            });

            await test.step("Send `GET /api/admin/courses/<draftCourseId>`", async () => {
                const response = await adminApi.courses.getAdminCourseRequest(
                    draft.courseId,
                );
                expect(response.status()).toBe(200);
                const body = await response.json();
                expect(body.course).toMatchObject(draftFields);
                expect(body.chapters).toMatchObject([
                    { ...chapter, published: 1 },
                    { title: "Чернетка розділу", published: 0 },
                ]);
            });

            await test.step("Send `GET /api/admin/courses/<draftCourseId>/chapters/<chapterId>`", async () => {
                const response = await adminApi.chapters.getAdminChapterRequest(
                    draft.courseId,
                    draft.chapters[0].chapterId,
                );
                expect(response.status()).toBe(200);
                const body = await response.json();
                expect(body.chapter.title).toBe(chapter.title);

                const [quiz, code] = body.exercises;
                expect(quiz).toMatchObject({
                    answer: quizExercise.answer,
                    options: expect.any(String),
                });
                expect(JSON.parse(quiz.options)).toEqual(quizExercise.options);
                expect(code).toMatchObject({
                    starter: sumExercise.starter,
                    tests: expect.any(String),
                });
                expect(JSON.parse(code.tests)).toEqual(sumExercise.tests);
            });
        },
    );

    const unknownCases = [
        {
            testId: "API-0517",
            title: "Unknown course can't be read",
            send: (api: Api, courseId: string) =>
                api.courses.getAdminCourseRequest(courseId),
        },
        {
            testId: "API-0518",
            title: "Unknown course can't be replaced",
            send: (api: Api, courseId: string) =>
                api.courses.updateCourseRequest(courseId, {
                    title: "QA Title",
                }),
        },
        {
            testId: "API-0519",
            title: "Unknown course can't be deleted",
            send: (api: Api, courseId: string) =>
                api.courses.deleteCourseRequest(courseId),
        },
    ];

    for (const row of unknownCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@admin-courses"] },
            async ({ adminApi }) => {
                await test.step("As the admin, send the row's request with an unknown course ID", async () => {
                    const response = await row.send(
                        adminApi,
                        `unknown-${crypto.randomUUID()}`,
                    );
                    expect(response.status()).toBe(404);
                    expect(await response.json()).toEqual({
                        error: messages.courseNotFound,
                    });
                });
            },
        );
    }
});
