// plan: specs/completion.plan.md
import { expect, test } from "@fixtures";

test.describe("Dashboard cards", () => {
    test(
        "[E2E-1001] Dashboard shows each enrolled course with its own progress",
        { tag: ["@e2e", "@completion"] },
        async ({
            createCourse,
            createEnrolledCourse,
            markAsRead,
            signedInStudent: _,
            dashboardPage,
        }) => {
            const { titleA, titleB, titleC } =
                await test.step("Create courses A, B and C, enrol in A and B, and read a chapter of each", async () => {
                    const a = await createEnrolledCourse({ title: "Перший" });
                    const b = await createEnrolledCourse(
                        { title: "Перший" },
                        { title: "Другий" },
                        { title: "Третій" },
                    );
                    const c = await createCourse({ title: "Перший" });
                    await markAsRead(a.chapters[0], b.chapters[0]);
                    return {
                        titleA: a.title,
                        titleB: b.title,
                        titleC: c.title,
                    };
                });

            await test.step("Open the dashboard", async () => {
                const cardA = dashboardPage.courseCard(titleA);
                const cardB = dashboardPage.courseCard(titleB);
                await dashboardPage.open();

                await expect(cardA.locators.statusBadge).toHaveText(
                    "Завершено",
                );
                await expect(cardA.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 1",
                );
                await expect(cardA.locators.progressBar).toHaveAccessibleName(
                    `Прогрес: ${titleA}`,
                );
                await expect(cardA.locators.progressBar).toHaveAttribute(
                    "value",
                    "100",
                );
                await expect(cardA.locators.percent).toHaveText("100%");
                await expect(cardA.locators.continueLink).toBeVisible();

                await expect(cardB.locators.statusBadge).toHaveText(
                    "У процесі",
                );
                await expect(cardB.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 3",
                );
                await expect(cardB.locators.progressBar).toHaveAccessibleName(
                    `Прогрес: ${titleB}`,
                );
                await expect(cardB.locators.progressBar).toHaveAttribute(
                    "value",
                    "33",
                );
                await expect(cardB.locators.percent).toHaveText("33%");
                await expect(cardB.locators.continueLink).toBeVisible();

                await expect(
                    dashboardPage.courseCard(titleC).locators.root,
                ).toBeHidden();
            });
        },
    );

    test(
        "[E2E-1002] A course without published chapters stays at 0%",
        { tag: ["@e2e", "@completion"] },
        async ({
            createEnrolledCourse,
            signedInStudent: _,
            dashboardPage,
            coursePage,
            page,
        }) => {
            const { courseId, title } =
                await test.step("Create a course whose only chapter is a draft and enrol the student", () =>
                    createEnrolledCourse({ published: false }));

            const card = dashboardPage.courseCard(title);

            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 0 / 0",
                );
                await expect(card.locators.percent).toHaveText("0%");
                await expect(card.locators.progressBar).toHaveAttribute(
                    "value",
                    "0",
                );
            });

            await test.step("Click `Продовжити →` on the card", async () => {
                await card.continueLearning();
                await expect(page).toHaveURL(`/courses/${courseId}`);
                await expect(coursePage.locators.courseTitle).toHaveText(title);
            });
        },
    );

    test(
        "[E2E-1003] New student sees an empty dashboard with a link to the catalog",
        { tag: ["@e2e", "@completion"] },
        async ({ signedInStudent: _, dashboardPage, page }) => {
            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(dashboardPage.locators.heading).toBeVisible();
                await expect(
                    dashboardPage.locators.emptyStateMessage,
                ).toBeVisible();
                await expect(dashboardPage.locators.courseCards).toHaveCount(0);
                await expect(
                    dashboardPage.locators.chooseCourseLink,
                ).toBeVisible();
            });

            await test.step("Click `Обрати курс →`", async () => {
                await dashboardPage.chooseCourse();
                await expect(page).toHaveURL("/courses");
            });
        },
    );
});
