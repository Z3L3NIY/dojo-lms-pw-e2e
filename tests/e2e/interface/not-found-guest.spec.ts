// plan: specs/interface.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";
import { missingPage } from "./interface.data";

const addressCases = [
    {
        testId: "E2E-1951",
        title: "An unknown address shows the 404",
        address: "/nope",
    },
    {
        testId: "E2E-1952",
        title: "A missing course shows the 404",
        address: "/courses/unknown-id",
    },
];

test.describe("Missing pages for a guest", () => {
    test.use({
        ignoredConsoleErrors: [
            [missingPage(/\/(nope|unknown-id)$/)],
            { scope: "test" },
        ],
    });

    for (const row of addressCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({ notFoundPage, coursesPage, page }) => {
                await test.step("Open the address", async () => {
                    expect(await notFoundPage.openAddress(row.address)).toBe(
                        404,
                    );
                    await expect(notFoundPage.locators.heading).toHaveText(
                        messages.pageNotFound,
                    );
                });

                await test.step("Click `Повернутися до курсів →`", async () => {
                    await notFoundPage.backToCourses();
                    await expect(page).toHaveURL("/courses");
                    await expect(coursesPage.locators.heading).toBeVisible();
                });
            },
        );
    }
});
