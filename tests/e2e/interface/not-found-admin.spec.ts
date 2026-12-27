// plan: specs/interface.plan.md
import { messages, seededUsers } from "@data";
import { expect, test } from "@fixtures";
import { missingPage } from "./interface.data";

const addressCases = [
    {
        testId: "E2E-1956",
        title: "A missing course has no admin page",
        address: (_: string) => "/admin/courses/unknown-id",
    },
    {
        testId: "E2E-1957",
        title: "A missing chapter has no admin page",
        address: (courseId: string) =>
            `/admin/courses/${courseId}/chapters/unknown-id`,
    },
    {
        testId: "E2E-1958",
        title: "A missing chapter has no lesson for the admin",
        address: (courseId: string) => `/learn/${courseId}/unknown-id`,
    },
];

test.describe("Missing pages for the admin", () => {
    test.use({
        signedInAs: seededUsers.admin,
        ignoredConsoleErrors: [
            [missingPage(/\/unknown-id$/)],
            { scope: "test" },
        ],
    });

    for (const row of addressCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({ createCourse, notFoundPage, page }) => {
                const { courseId } =
                    await test.step("Create a course without chapters", () =>
                        createCourse());

                await test.step("Open the address", async () => {
                    expect(
                        await notFoundPage.openAddress(row.address(courseId)),
                    ).toBe(404);
                    await expect(notFoundPage.locators.heading).toHaveText(
                        messages.pageNotFound,
                    );
                });

                await test.step("Click `Повернутися до курсів →`", async () => {
                    await notFoundPage.backToCourses();
                    await expect(page).toHaveURL("/courses");
                });
            },
        );
    }
});
