// plan: specs/interface.plan.md
import { demoCourse } from "@data";
import { expect, test, type PageObjects } from "@fixtures";

const linkCases = [
    {
        testId: "E2E-1959",
        title: "Guest opens the catalog by `Курси`",
        link: "`Курси`",
        click: ({ coursePage }: PageObjects) => coursePage.header.goToCourses(),
    },
    {
        testId: "E2E-1960",
        title: "Guest opens the catalog by the brand",
        link: "the brand `dojo`",
        click: ({ coursePage }: PageObjects) => coursePage.header.goToBrand(),
    },
];

test.describe("Header links of a guest", () => {
    for (const row of linkCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({ pageObjects, coursePage, coursesPage, page }) => {
                await test.step("Open the course page", async () => {
                    await coursePage.openById(demoCourse.id);
                    await expect(coursePage.locators.courseTitle).toHaveText(
                        demoCourse.title,
                    );
                });

                await test.step(`Click ${row.link}`, async () => {
                    await row.click(pageObjects);
                    await expect(page).toHaveURL("/courses");
                    await expect(coursesPage.locators.heading).toBeVisible();
                });
            },
        );
    }

    test(
        "[E2E-1975] The header navigation has an accessible name",
        { tag: ["@e2e", "@interface"] },
        async ({ coursePage }) => {
            const { navigation, navigationCoursesLink } =
                coursePage.header.locators;

            await test.step("Open the course page", async () => {
                await coursePage.openById(demoCourse.id);
                await expect(navigation).toBeVisible();
                await expect(navigationCoursesLink).toBeVisible();
            });
        },
    );
});
