// plan: specs/catalog.plan.md
import { seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("The admin's catalog", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-1602] The admin's card also counts only published chapters",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCourse, coursesPage }) => {
            const course =
                await test.step("Create a course with a published and a draft chapter", () =>
                    createCourse(
                        { title: "Перший" },
                        { title: "Чернетка розділу", published: false },
                    ));

            await test.step("Open the catalog", async () => {
                await coursesPage.open();
                await expect(
                    coursesPage.header.locators.manageCoursesLink,
                ).toBeVisible();
                await expect(
                    coursesPage.catalogCard(course.title).locators.chapterCount,
                ).toHaveText("Розділів: 1");
            });
        },
    );
});
