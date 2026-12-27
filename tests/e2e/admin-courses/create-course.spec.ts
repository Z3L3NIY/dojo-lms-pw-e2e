// plan: specs/admin-courses.plan.md
import { createCategory, createCourseData, messages, seededUsers } from "@data";
import { expect, test } from "@fixtures";

/** A unique value of exactly `length` characters. */
const ofLength = (length: number) => crypto.randomUUID().padEnd(length, "a");

test.describe("Creating a course", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-0502] Admin creates a course with all fields and lands on its page",
        { tag: ["@e2e", "@admin-courses"] },
        async ({
            page,
            cleanup,
            adminCoursesPage,
            adminCoursePage,
            coursePage,
        }) => {
            const course = createCourseData({
                description: "## Підзаголовок\n\nРядок **жирний**.",
                category: createCategory(),
            });
            const form = adminCoursePage.settingsForm.locators;

            await test.step("Open `/admin/courses`", async () => {
                await adminCoursesPage.open();
                await expect(adminCoursesPage.locators.heading).toBeVisible();
            });

            const courseId =
                await test.step("Fill `Назва курсу` with a unique title, `Опис курсу (Markdown)` with `## Підзаголовок`, an empty line and `Рядок **жирний**.`, `Категорія` with a unique category, tick `Опубліковано`, and click `Створити курс`", async () => {
                    const id = await adminCoursesPage.createCourse(course);
                    cleanup.addCourse(id);
                    await expect(page).toHaveURL(`/admin/courses/${id}`);
                    await expect(adminCoursePage.locators.heading).toHaveText(
                        course.title,
                    );
                    return id;
                });

            await test.step("Reload the page", async () => {
                await adminCoursePage.reload();
                await expect(form.titleInput).toHaveValue(course.title);
                await expect(form.descriptionInput).toHaveValue(
                    course.description,
                );
                await expect(form.categoryInput).toHaveValue(course.category);
                await expect(form.publishedCheckbox).toBeChecked();
            });

            await test.step("Open `/courses/<courseId>`", async () => {
                await coursePage.openById(courseId);
                await expect(coursePage.locators.courseTitle).toHaveText(
                    course.title,
                );
                await expect(
                    coursePage.pageText(`// ${course.category}`),
                ).toBeVisible();
                await expect(coursePage.locators.descriptionHeading).toHaveText(
                    "Підзаголовок",
                );
                await expect(
                    coursePage.locators.descriptionBoldText,
                ).toHaveText("жирний");
            });
        },
    );

    test.describe("Title rejected by the server", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 400",
                        url: "/api/courses",
                        reason: "An invalid course is rejected with 400",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-0503] A title that the server rejects keeps the form filled",
            { tag: ["@e2e", "@admin-courses"] },
            async ({ page, adminCoursesPage }) => {
                const course = {
                    title: " a ",
                    description: "Опис, що залишається",
                    category: "Категорія, що залишається",
                };
                const form = adminCoursesPage.newCourseForm.locators;

                await test.step("Open `/admin/courses`", async () => {
                    await adminCoursesPage.open();
                    await expect(form.createButton).toBeVisible();
                    await expect(form.errorMessage).toBeHidden();
                });

                await test.step("Fill `Назва курсу` with `a` with one space on each side, `Опис курсу (Markdown)` with `Опис, що залишається`, `Категорія` with `Категорія, що залишається`, and click `Створити курс`", async () => {
                    await adminCoursesPage.attemptCreateCourse(course);
                    await expect(form.errorMessage).toHaveText(
                        messages.titleTooShort,
                    );
                    await expect(page).toHaveURL("/admin/courses");
                    await expect(form.titleInput).toHaveValue(course.title);
                    await expect(form.descriptionInput).toHaveValue(
                        course.description,
                    );
                    await expect(form.categoryInput).toHaveValue(
                        course.category,
                    );
                    await expect(form.createButton).toBeEnabled();
                });
            },
        );
    });

    test.describe("Input over the limit", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 400",
                        url: "/api/courses",
                        reason: "An invalid course is rejected with 400",
                    },
                ],
                { scope: "test" },
            ],
        });

        const overLimitCases = [
            {
                testId: "E2E-0510",
                title: "Title over 180 characters shows an error",
                overrides: () => ({ title: ofLength(181) }),
                error: messages.titleTooLong,
            },
            {
                testId: "E2E-0511",
                title: "Description over 10000 characters shows an error",
                overrides: () => ({ description: "a".repeat(10001) }),
                error: messages.descriptionTooLong,
            },
            {
                testId: "E2E-0512",
                title: "Category over 80 characters shows an error",
                overrides: () => ({ category: ofLength(81) }),
                error: messages.categoryTooLong,
            },
        ];

        for (const { testId, title, overrides, error } of overLimitCases) {
            // Known issue B6: the form cuts long input without a message and creates the course
            test.fail(
                `[${testId}] ${title}`,
                { tag: ["@e2e", "@admin-courses"] },
                async ({ page, cleanup, adminCoursesPage }) => {
                    await test.step("Open `/admin/courses`, fill the form with a unique title and the value from the table, and click `Створити курс`", async () => {
                        await adminCoursesPage.open();
                        const courseId =
                            await adminCoursesPage.createCourseIfAccepted(
                                createCourseData({
                                    ...overrides(),
                                    published: false,
                                }),
                            );
                        cleanup.addCourse(courseId);
                        await expect(
                            adminCoursesPage.newCourseForm.locators
                                .errorMessage,
                        ).toHaveText(error);
                        await expect(page).toHaveURL("/admin/courses");
                    });
                },
            );
        }
    });
});
