// plan: specs/admin-courses.plan.md
import { seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("The admin's course list", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-0501] The list shows drafts and published courses, newest first, and links to their admin pages",
        { tag: ["@e2e", "@admin-courses"] },
        async ({
            page,
            createCustomCourse,
            adminCoursesPage,
            adminCoursePage,
        }) => {
            const { published, draft } =
                await test.step("Create a published course and then a draft one", async () => {
                    const published = await createCustomCourse({});
                    const draft = await createCustomCourse({
                        published: false,
                    });
                    return { published, draft };
                });

            const draftLink = adminCoursesPage.courseLink(draft.title);
            const publishedLink = adminCoursesPage.courseLink(published.title);

            await test.step("Open `/admin/courses`", async () => {
                await adminCoursesPage.open();
                await expect(
                    adminCoursesPage.locators.listHeading,
                ).toBeVisible();
                await expect(draftLink).toBeVisible();
                await expect(publishedLink).toBeVisible();
                // Both links in the page's order: the newer draft first
                await expect(draftLink.or(publishedLink)).toHaveText([
                    draft.title,
                    published.title,
                ]);
            });

            await test.step("Click the draft course's link", async () => {
                await adminCoursesPage.openCourse(draft.title);
                await expect(page).toHaveURL(
                    `/admin/courses/${draft.courseId}`,
                );
                await expect(adminCoursePage.locators.heading).toHaveText(
                    draft.title,
                );
            });

            await test.step("Open `/admin/courses` and click the published course's link", async () => {
                await adminCoursesPage.open();
                await adminCoursesPage.openCourse(published.title);
                await expect(page).toHaveURL(
                    `/admin/courses/${published.courseId}`,
                );
                await expect(adminCoursePage.locators.heading).toHaveText(
                    published.title,
                );
            });
        },
    );
});
