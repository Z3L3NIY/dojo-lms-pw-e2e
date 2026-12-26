// plan: specs/access-control.plan.md
import { expect, test, type PageObjects } from "@fixtures";
import { chapterTitle, createCourseWithChapter } from "./access-control.data";

/** The IDs that the routes of the table need. */
type Ids = {
    courseId: string;
    chapterId: string;
    draftChapterId: string;
    draftCourseId: string;
    draftCourseChapterId: string;
};

test.describe("Guest is sent to sign in", () => {
    const routeCases = [
        {
            testId: "E2E-0701",
            title: "Guest is sent from a lesson to sign in",
            open: (pages: PageObjects, ids: Ids) =>
                pages.lessonPage.openById(ids.courseId, ids.chapterId),
        },
        {
            testId: "E2E-0702",
            title: "Guest is sent from course management to sign in",
            open: (pages: PageObjects) => pages.adminCoursesPage.open(),
        },
        {
            testId: "E2E-0703",
            title: "Guest is sent from an admin course page to sign in",
            open: (pages: PageObjects, ids: Ids) =>
                pages.adminCoursePage.openById(ids.courseId),
        },
        {
            testId: "E2E-0704",
            title: "Guest is sent from an admin chapter page to sign in",
            open: (pages: PageObjects, ids: Ids) =>
                pages.adminChapterPage.openById(ids.courseId, ids.chapterId),
        },
        {
            testId: "E2E-0705",
            title: "Guest is sent from /admin to sign in",
            open: (pages: PageObjects) =>
                pages.adminCoursesPage.openAdminRoot(),
        },
        {
            testId: "E2E-0706",
            title: "Guest is sent from a draft chapter to sign in",
            open: (pages: PageObjects, ids: Ids) =>
                pages.lessonPage.openById(ids.courseId, ids.draftChapterId),
        },
        {
            testId: "E2E-0707",
            title: "Guest is sent from a draft course's lesson to sign in",
            open: (pages: PageObjects, ids: Ids) =>
                pages.lessonPage.openById(
                    ids.draftCourseId,
                    ids.draftCourseChapterId,
                ),
        },
    ];

    for (const row of routeCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@access-control"] },
            async ({ adminApi, cleanup, pageObjects, signInPage, page }) => {
                const ids =
                    await test.step("Create a published and a draft course with chapters", async () => {
                        const published = await createCourseWithChapter(
                            adminApi,
                            cleanup,
                        );
                        const draftChapterId =
                            await adminApi.chapters.createChapter(
                                published.courseId,
                                { title: chapterTitle, published: false },
                            );
                        const draft = await createCourseWithChapter(
                            adminApi,
                            cleanup,
                            { publishedCourse: false },
                        );
                        return {
                            ...published,
                            draftChapterId,
                            draftCourseId: draft.courseId,
                            draftCourseChapterId: draft.chapterId,
                        };
                    });

                await test.step("Open the route from the table", async () => {
                    await row.open(pageObjects, ids);
                    await expect(page).toHaveURL("/sign-in");
                    await expect(signInPage.locators.heading).toBeVisible();
                });
            },
        );
    }
});
