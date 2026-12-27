// plan: specs/drafts.plan.md
import { createCourseData, messages, seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("A new course is a draft unless published", () => {
    test.use({
        signedInAs: seededUsers.admin,
        ignoredConsoleErrors: [
            [
                {
                    message: "status of 404",
                    url: /\/courses\/[^/]+$/,
                    reason: "A draft course has no public page, not even for the admin",
                },
            ],
            { scope: "test" },
        ],
    });

    const newCourseCases = [
        {
            testId: "E2E-1106",
            title: "A course created without the tick is a draft",
            published: false,
            badge: "Чернетка",
            publicHeading: () => messages.pageNotFound,
        },
        {
            testId: "E2E-1107",
            title: "A course created with the tick is published",
            published: true,
            badge: "Опубліковано",
            publicHeading: (courseTitle: string) => courseTitle,
        },
    ];

    for (const row of newCourseCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@drafts"] },
            async ({
                cleanup,
                adminCoursesPage,
                adminCoursePage,
                coursePage,
                page,
            }) => {
                const { title } = createCourseData();

                await test.step("Open course management", async () => {
                    await adminCoursesPage.open();
                    await expect(
                        adminCoursesPage.newCourseForm.locators
                            .publishedCheckbox,
                    ).not.toBeChecked();
                });

                const courseId =
                    await test.step("Type the title in `Назва курсу`, set the checkbox as the table says, and click `Створити курс`", async () => {
                        const id = await adminCoursesPage.createCourse({
                            title,
                            published: row.published,
                        });
                        cleanup.addCourse(id);
                        await expect(page).toHaveURL(`/admin/courses/${id}`);
                        await expect(
                            adminCoursePage.locators.heading,
                        ).toHaveText(title);
                        await expect(
                            adminCoursePage.settingsForm.locators
                                .publishedCheckbox,
                        ).toBeChecked({ checked: row.published });
                        return id;
                    });

                await test.step("Open `/admin/courses`", async () => {
                    await adminCoursesPage.open();
                    await expect(
                        adminCoursesPage.courseItem(title).locators.statusBadge,
                    ).toHaveText(row.badge);
                });

                await test.step("Open `/courses/<courseId>`", async () => {
                    await coursePage.openById(courseId);
                    await expect(coursePage.locators.courseTitle).toHaveText(
                        row.publicHeading(title),
                    );
                });
            },
        );
    }
});
