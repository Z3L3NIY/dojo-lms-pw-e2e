// plan: specs/interface.plan.md
import { demoCourse, messages } from "@data";
import { expect, test } from "@fixtures";
import { missingPage } from "./interface.data";

const lessonCases = [
    {
        testId: "E2E-1953",
        title: "A missing chapter shows the 404",
        address: (courseId: string, _: string) =>
            `/learn/${courseId}/unknown-id`,
    },
    {
        testId: "E2E-1954",
        title: "A lesson of a missing course shows the 404",
        address: (_: string, chapterId: string) =>
            `/learn/unknown-id/${chapterId}`,
    },
];

test.describe("Missing lessons for a student", () => {
    test.use({
        ignoredConsoleErrors: [
            [missingPage(/\/learn\/[^/]+\/[^/]+$/)],
            { scope: "test" },
        ],
    });

    for (const row of lessonCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({
                createEnrolledCourse,
                signedInStudent: _,
                notFoundPage,
                page,
            }) => {
                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a course with one chapter and enrol the student", () =>
                        createEnrolledCourse({}));

                await test.step("Open the address", async () => {
                    expect(
                        await notFoundPage.openAddress(
                            row.address(courseId, chapterId),
                        ),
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

    test(
        "[E2E-1955] A student who isn't enrolled is sent to the catalog from a missing chapter",
        { tag: ["@e2e", "@interface"] },
        async ({ signedInStudent: _, notFoundPage, coursesPage, page }) => {
            await test.step("Open a missing chapter of the demo course", async () => {
                await notFoundPage.openAddress(
                    `/learn/${demoCourse.id}/unknown-id`,
                );
                await expect(page).toHaveURL("/courses");
                await expect(coursesPage.locators.heading).toBeVisible();
            });
        },
    );
});
