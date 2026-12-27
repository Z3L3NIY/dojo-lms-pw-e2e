// plan: specs/drafts.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Drafts in the catalog", () => {
    test.describe("A draft course", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 404",
                        url: /\/courses\/[^/]+$/,
                        reason: "A draft course has no public page",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-1101] A draft course isn't in the catalog and has no public page",
            { tag: ["@e2e", "@drafts"] },
            async ({
                createCourseWithDraftTwin,
                coursesPage,
                coursePage,
                notFoundPage,
            }) => {
                const { published, draft } =
                    await test.step("Create a published and a draft course", () =>
                        createCourseWithDraftTwin());

                await test.step("Open the catalog with the search `<title>`", async () => {
                    await coursesPage.openWithSearch(published.title);
                    await expect(
                        coursesPage.catalogCard(published.title).locators.title,
                    ).toBeVisible();
                    await expect(
                        coursesPage.catalogCard(draft.title).locators.title,
                    ).toHaveCount(0);
                    await expect(
                        coursesPage.categoryOption(published.data.category),
                    ).toHaveCount(1);
                    await expect(
                        coursesPage.categoryOption(draft.data.category),
                    ).toHaveCount(0);
                });

                await test.step("Open `/courses/<draftCourseId>`", async () => {
                    await coursePage.openById(draft.courseId);
                    await expect(coursePage.locators.courseTitle).toHaveText(
                        messages.pageNotFound,
                    );
                    await expect(
                        notFoundPage.locators.backToCoursesLink,
                    ).toBeVisible();
                    await expect(coursePage.pageText(draft.title)).toHaveCount(
                        0,
                    );
                });
            },
        );
    });

    test(
        "[E2E-1102] The catalog counts only published chapters",
        { tag: ["@e2e", "@drafts"] },
        async ({ createCourse, coursesPage }) => {
            const course =
                await test.step("Create a course with a draft chapter between two published ones", () =>
                    createCourse(
                        { title: "Перший" },
                        { title: "Чернетка розділу", published: false },
                        { title: "Третій" },
                    ));

            await test.step("Open the catalog with the search `<title>`", async () => {
                await coursesPage.openWithSearch(course.title);
                await expect(
                    coursesPage.catalogCard(course.title).locators.chapterCount,
                ).toHaveText("Розділів: 2");
            });
        },
    );
});
