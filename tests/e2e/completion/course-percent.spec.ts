// plan: specs/completion.plan.md
import { expect, test } from "@fixtures";

test.describe("Course percent", () => {
    test(
        "[E2E-1020] Percent follows completed chapters until the course is completed",
        { tag: ["@e2e", "@completion"] },
        async ({
            createEnrolledCourse,
            markAsRead,
            signedInStudent: _,
            dashboardPage,
        }) => {
            const course =
                await test.step("Create a course with three published chapters and a draft one", () =>
                    createEnrolledCourse(
                        { title: "Перший" },
                        { title: "Другий" },
                        { title: "Третій" },
                        { title: "Чернетка", published: false },
                    ));

            const [first, second, third] = course.chapters;
            const card = dashboardPage.courseCard(course.title);

            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 0 / 3",
                );
                await expect(card.locators.percent).toHaveText("0%");
            });

            await test.step("Mark the first chapter as read and reload the page", async () => {
                await markAsRead(first);
                await dashboardPage.reload();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 3",
                );
                await expect(card.locators.percent).toHaveText("33%");
            });

            await test.step("Mark the second chapter as read and reload the page", async () => {
                await markAsRead(second);
                await dashboardPage.reload();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 2 / 3",
                );
                await expect(card.locators.percent).toHaveText("67%");
            });

            await test.step("Mark the third chapter as read and reload the page", async () => {
                await markAsRead(third);
                await dashboardPage.reload();
                await expect(card.locators.statusBadge).toHaveText("Завершено");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 3 / 3",
                );
                await expect(card.locators.percent).toHaveText("100%");
                await expect(card.locators.progressBar).toHaveAttribute(
                    "value",
                    "100",
                );
            });
        },
    );

    test(
        "[E2E-1021] 199 of 200 chapters show 99%, not a completed course",
        { tag: ["@e2e", "@completion"] },
        async ({
            createEnrolledCourse,
            markAsRead,
            signedInStudent: _,
            dashboardPage,
        }) => {
            const course =
                await test.step("Create a course with 200 chapters and read 199 of them", async () => {
                    const created = await createEnrolledCourse(
                        ...Array.from({ length: 200 }, (_, index) => ({
                            title: `Розділ ${index + 1}`,
                        })),
                    );
                    await markAsRead(...created.chapters.slice(0, -1));
                    return created;
                });

            const card = dashboardPage.courseCard(course.title);

            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 199 / 200",
                );
                await expect(card.locators.percent).toHaveText("99%");
                await expect(card.locators.progressBar).toHaveAttribute(
                    "value",
                    "99",
                );
            });

            await test.step("Mark the last chapter as read and reload the page", async () => {
                await markAsRead(...course.chapters.slice(-1));
                await dashboardPage.reload();
                await expect(card.locators.statusBadge).toHaveText("Завершено");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 200 / 200",
                );
                await expect(card.locators.percent).toHaveText("100%");
            });
        },
    );
});
