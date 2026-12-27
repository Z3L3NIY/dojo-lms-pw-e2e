// plan: specs/admin-courses.plan.md
import { messages, seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("Deleting a course", () => {
    test.use({ signedInAs: seededUsers.admin });

    test.describe("Accepted confirm", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 404",
                        url: /\/admin\/courses\/[^/]+$/,
                        reason: "A deleted course has no admin page",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-0507] Admin deletes a course after accepting the confirm",
            { tag: ["@e2e", "@admin-courses"] },
            async ({
                page,
                createCustomCourse,
                adminCoursesPage,
                adminCoursePage,
            }) => {
                const { courseId, title } =
                    await test.step("Create a published course", () =>
                        createCustomCourse({}));

                await test.step("Open `/admin/courses`", async () => {
                    await adminCoursesPage.open();
                    await expect(
                        adminCoursesPage.courseLink(title),
                    ).toBeVisible();
                });

                await test.step("Click the link, then click `Видалити курс` and accept the confirm", async () => {
                    await adminCoursesPage.openCourse(title);
                    const confirmText =
                        await adminCoursePage.deleteCourseAndGetConfirmText(
                            courseId,
                        );
                    expect(confirmText).toBe(messages.deleteCourseConfirm);
                    await expect(page).toHaveURL("/admin/courses");
                    await expect(
                        adminCoursesPage.locators.listHeading,
                    ).toBeVisible();
                    await expect(
                        adminCoursesPage.courseLink(title),
                    ).toHaveCount(0);
                });

                await test.step("Open `/admin/courses/<courseId>`", async () => {
                    await adminCoursePage.openById(courseId);
                    await expect(adminCoursePage.locators.heading).toHaveText(
                        messages.pageNotFound,
                    );
                });
            },
        );
    });

    test(
        "[E2E-0508] Dismissing the confirm keeps the course",
        { tag: ["@e2e", "@admin-courses"] },
        async ({
            page,
            createCustomCourse,
            adminCoursesPage,
            adminCoursePage,
            apiRequests,
        }) => {
            const { courseId, title } =
                await test.step("Create a published course", () =>
                    createCustomCourse({}));

            await test.step("Open `/admin/courses`", async () => {
                await adminCoursesPage.open();
                await expect(adminCoursesPage.courseLink(title)).toBeVisible();
            });

            await test.step("Click the link, then click `Видалити курс` and dismiss the confirm", async () => {
                await adminCoursesPage.openCourse(title);
                const confirmText =
                    await adminCoursePage.cancelDeleteCourseAndGetConfirmText();
                expect(confirmText).toBe(messages.deleteCourseConfirm);
                await expect(page).toHaveURL(`/admin/courses/${courseId}`);
            });

            await test.step("Reload the page", async () => {
                await adminCoursePage.reload();
                await expect(adminCoursePage.locators.heading).toHaveText(
                    title,
                );
                expect(apiRequests).toEqual([]);
            });

            await test.step("Open `/admin/courses`", async () => {
                await adminCoursesPage.open();
                await expect(adminCoursesPage.courseLink(title)).toBeVisible();
            });
        },
    );
});
