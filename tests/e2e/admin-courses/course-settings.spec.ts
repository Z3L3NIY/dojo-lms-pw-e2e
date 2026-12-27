// plan: specs/admin-courses.plan.md
import { createCategory, createCourseData, messages, seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("Course settings", () => {
    test.use({ signedInAs: seededUsers.admin });

    test.describe("Publishing and unpublishing", () => {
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

        const publishCases = [
            {
                testId: "E2E-0504",
                title: "Admin publishes a course",
                before: false,
                linksBefore: 0,
                after: true,
                linksAfter: 1,
                publicHeading: (courseTitle: string) => courseTitle,
                badge: "Опубліковано",
            },
            {
                testId: "E2E-0505",
                title: "Admin unpublishes a course",
                before: true,
                linksBefore: 1,
                after: false,
                linksAfter: 0,
                publicHeading: () => messages.pageNotFound,
                badge: "Чернетка",
            },
        ];

        for (const row of publishCases) {
            test(
                `[${row.testId}] ${row.title}`,
                { tag: ["@e2e", "@admin-courses"] },
                async ({
                    createCustomCourse,
                    adminCoursePage,
                    adminCoursesPage,
                    coursePage,
                }) => {
                    const { courseId, title } =
                        await test.step("Create a course in the state before", () =>
                            createCustomCourse({
                                category: createCategory(),
                                published: row.before,
                            }));

                    const form = adminCoursePage.settingsForm.locators;

                    await test.step("Open the admin course page", async () => {
                        await adminCoursePage.openById(courseId);
                        await expect(form.publishedCheckbox).toBeChecked({
                            checked: row.before,
                        });
                        await expect(
                            adminCoursePage.locators.viewCourseLink,
                        ).toHaveCount(row.linksBefore);
                    });

                    await test.step("Set the checkbox `Опубліковано` to the state after and click `Зберегти курс`", async () => {
                        await adminCoursePage.saveSettings(courseId, {
                            published: row.after,
                        });
                        await expect(form.savedStatus).toHaveText("Збережено");
                        await expect(
                            adminCoursePage.locators.viewCourseLink,
                        ).toHaveCount(row.linksAfter);
                    });

                    await test.step("Reload the page", async () => {
                        await adminCoursePage.reload();
                        await expect(form.publishedCheckbox).toBeChecked({
                            checked: row.after,
                        });
                    });

                    await test.step("Open `/courses/<courseId>`", async () => {
                        await coursePage.openById(courseId);
                        await expect(
                            coursePage.locators.courseTitle,
                        ).toHaveText(row.publicHeading(title));
                    });

                    await test.step("Open `/admin/courses`", async () => {
                        await adminCoursesPage.open();
                        await expect(
                            adminCoursesPage.courseItem(title).locators
                                .statusBadge,
                        ).toHaveText(row.badge);
                    });
                },
            );
        }
    });

    test(
        "[E2E-0506] Admin edits a published course, and it stays published",
        { tag: ["@e2e", "@admin-courses"] },
        async ({ createCustomCourse, adminCoursePage, coursePage }) => {
            const { courseId, data } =
                await test.step("Create a published course", () =>
                    createCustomCourse({ category: createCategory() }));

            const changes = {
                title: createCourseData().title,
                description: `Новий опис ${crypto.randomUUID()}`,
                category: createCategory(),
            };
            const form = adminCoursePage.settingsForm.locators;

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(form.titleInput).toHaveValue(data.title);
                await expect(form.descriptionInput).toHaveValue(
                    data.description,
                );
                await expect(form.categoryInput).toHaveValue(data.category);
                await expect(form.publishedCheckbox).toBeChecked();
            });

            await test.step("Replace `Назва курсу`, `Опис курсу (Markdown)` and `Категорія` with new unique values and click `Зберегти курс`, without touching the checkbox", async () => {
                await adminCoursePage.saveSettings(courseId, changes);
                await expect(form.savedStatus).toHaveText("Збережено");
                await expect(adminCoursePage.locators.heading).toHaveText(
                    changes.title,
                );
            });

            await test.step("Reload the page", async () => {
                await adminCoursePage.reload();
                await expect(form.titleInput).toHaveValue(changes.title);
                await expect(form.descriptionInput).toHaveValue(
                    changes.description,
                );
                await expect(form.categoryInput).toHaveValue(changes.category);
                await expect(form.publishedCheckbox).toBeChecked();
            });

            await test.step("Open `/courses/<courseId>`", async () => {
                await coursePage.openById(courseId);
                await expect(coursePage.locators.courseTitle).toHaveText(
                    changes.title,
                );
                await expect(
                    coursePage.pageText(`// ${changes.category}`),
                ).toBeVisible();
                await expect(coursePage.locators.description).toHaveText(
                    changes.description,
                );
            });
        },
    );
});
