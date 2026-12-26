// plan: specs/access-control.plan.md
import { expect, test, type PageObjects } from "@fixtures";
import { chapterTitle, createCourseWithChapter } from "./access-control.data";

type Ids = { courseId: string; chapterId: string };

test.describe("Student is turned away from closed pages", () => {
    const adminRouteCases = [
        {
            testId: "E2E-0708",
            title: "Student is sent from course management to dashboard",
            open: (pages: PageObjects) => pages.adminCoursesPage.open(),
        },
        {
            testId: "E2E-0709",
            title: "Student is sent from an admin course page to dashboard",
            open: (pages: PageObjects, ids: Ids) =>
                pages.adminCoursePage.openById(ids.courseId),
        },
        {
            testId: "E2E-0710",
            title: "Student is sent from an admin chapter page to dashboard",
            open: (pages: PageObjects, ids: Ids) =>
                pages.adminChapterPage.openById(ids.courseId, ids.chapterId),
        },
        {
            testId: "E2E-0711",
            title: "Student is sent from /admin to the dashboard",
            open: (pages: PageObjects) =>
                pages.adminCoursesPage.openAdminRoot(),
        },
    ];

    for (const row of adminRouteCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@access-control"] },
            async ({
                adminApi,
                cleanup,
                signedInStudent: _,
                pageObjects,
                dashboardPage,
                page,
            }) => {
                const ids =
                    await test.step("Create a published course with a chapter", () =>
                        createCourseWithChapter(adminApi, cleanup));

                await test.step("Open the route from the table", async () => {
                    await row.open(pageObjects, ids);
                    await expect(page).toHaveURL("/dashboard");
                    await expect(dashboardPage.locators.heading).toBeVisible();
                });
            },
        );
    }

    const lessonCases = [
        {
            testId: "E2E-0712",
            title: "Unenrolled student is sent from a lesson to catalog",
            chapter: "chapterId",
        },
        {
            testId: "E2E-0713",
            title: "Unenrolled student is sent from a draft chapter",
            chapter: "draftChapterId",
        },
    ] as const;

    for (const row of lessonCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@access-control"] },
            async ({
                adminApi,
                cleanup,
                signedInStudent: _,
                lessonPage,
                coursesPage,
                page,
            }) => {
                const ids =
                    await test.step("Create a published course with a published and a draft chapter", async () => {
                        const course = await createCourseWithChapter(
                            adminApi,
                            cleanup,
                        );
                        const draftChapterId =
                            await adminApi.chapters.createChapter(
                                course.courseId,
                                { title: chapterTitle, published: false },
                            );
                        return { ...course, draftChapterId };
                    });

                await test.step("Open the route from the table", async () => {
                    await lessonPage.openById(ids.courseId, ids[row.chapter]);
                    await expect(page).toHaveURL("/courses");
                    await expect(coursesPage.locators.heading).toBeVisible();
                });
            },
        );
    }
});
