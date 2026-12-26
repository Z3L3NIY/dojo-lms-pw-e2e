// plan: specs/drafts.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Unpublishing a course", () => {
    test.describe("for an enrolled student", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 404",
                        url: /\/learn\/[^/]+\/[^/]+$/,
                        reason: "A lesson of an unpublished course isn't found",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-1103] Unpublishing a course takes it away from an enrolled student",
            { tag: ["@e2e", "@drafts"] },
            async ({
                createEnrolledCourse,
                markAsRead,
                setCoursePublished,
                signedInStudent: _,
                dashboardPage,
                lessonPage,
            }) => {
                const course =
                    await test.step("Create a course and mark its first chapter as read", async () => {
                        const created = await createEnrolledCourse(
                            { title: "Перший" },
                            { title: "Другий" },
                        );
                        await markAsRead(created.chapters[0]);
                        return created;
                    });

                const card = dashboardPage.courseCard(course.title);

                await test.step("Open the dashboard", async () => {
                    await dashboardPage.open();
                    await expect(card.locators.completedChapters).toHaveText(
                        "Завершено розділів: 1 / 2",
                    );
                    await expect(card.locators.percent).toHaveText("50%");
                });

                await test.step("As the admin, unpublish the course, and reload the page", async () => {
                    await setCoursePublished(course, false);
                    await dashboardPage.reload();
                    await expect(
                        dashboardPage.locators.emptyStateMessage,
                    ).toBeVisible();
                    await expect(card.locators.root).toHaveCount(0);
                });

                await test.step("Open the lesson of `Перший`, `/learn/<courseId>/<chapterId>`", async () => {
                    await lessonPage.openById(
                        course.courseId,
                        course.chapters[0].chapterId,
                    );
                    await expect(lessonPage.locators.heading).toHaveText(
                        messages.pageNotFound,
                    );
                });
            },
        );
    });

    test(
        "[E2E-1104] Publishing the course again brings it back with its progress",
        { tag: ["@e2e", "@drafts"] },
        async ({
            createEnrolledCourse,
            markAsRead,
            setCoursePublished,
            signedInStudent: _,
            dashboardPage,
            lessonPage,
        }) => {
            const course =
                await test.step("Create a course, mark its first chapter as read and unpublish it", async () => {
                    const created = await createEnrolledCourse(
                        { title: "Перший" },
                        { title: "Другий" },
                    );
                    await markAsRead(created.chapters[0]);
                    await setCoursePublished(created, false);
                    return created;
                });

            const card = dashboardPage.courseCard(course.title);

            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(
                    dashboardPage.locators.emptyStateMessage,
                ).toBeVisible();
            });

            await test.step("As the admin, publish the course, and reload the page", async () => {
                await setCoursePublished(course, true);
                await dashboardPage.reload();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 2",
                );
                await expect(card.locators.percent).toHaveText("50%");
            });

            await test.step("Click `Продовжити →` on the card", async () => {
                await card.continueLearning();
                await expect(lessonPage.locators.heading).toHaveText("Другий");
            });
        },
    );
});
