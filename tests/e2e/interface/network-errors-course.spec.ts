// plan: specs/interface.plan.md
import type { Locator, Page } from "@playwright/test";
import { messages } from "@data";
import { expect, test, type PageObjects } from "@fixtures";
import { abortedRequest } from "./interface.data";

type CoursePageAction = {
    button: Locator;
    errorMessage: Locator;
    click: () => Promise<void>;
    expectResult: () => Promise<void>;
};

const coursePageCases = [
    {
        testId: "E2E-1903",
        title: "Enrolment can be repeated on a network error",
        request: (courseId: string) => `/api/courses/${courseId}/enroll`,
        action: ({ coursePage }: PageObjects, _: Page): CoursePageAction => ({
            button: coursePage.locators.enrolButton,
            errorMessage: coursePage.locators.errorMessage,
            click: () => coursePage.enrol(),
            expectResult: () =>
                expect(coursePage.locators.goToLearningLink).toBeVisible(),
        }),
    },
    {
        testId: "E2E-1904",
        title: "Sign-out can be repeated on a network error",
        request: () => "/api/auth/sign-out",
        action: (
            { coursePage }: PageObjects,
            page: Page,
        ): CoursePageAction => ({
            button: coursePage.header.locators.signOutButton,
            errorMessage: coursePage.header.locators.errorMessage,
            click: () => coursePage.header.signOut(),
            expectResult: () => expect(page).toHaveURL("/sign-in"),
        }),
    },
];

test.describe("No response on the course page", () => {
    test.use({
        ignoredConsoleErrors: [
            [abortedRequest(/\/(enroll|sign-out)$/)],
            { scope: "test" },
        ],
    });

    for (const row of coursePageCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({
                createCourse,
                signedInStudent: _,
                pageObjects,
                abortRequests,
                page,
            }) => {
                const { courseId } =
                    await test.step("Create a published course with one chapter", () =>
                        createCourse({}));

                const action = row.action(pageObjects, page);
                const coursePath = `/courses/${courseId}`;

                await test.step("Open the course page", async () => {
                    await pageObjects.coursePage.openById(courseId);
                    await expect(action.button).toBeVisible();
                });

                const aborted =
                    await test.step("Make the request get no response, and click the button", async () => {
                        const requests = await abortRequests(
                            "POST",
                            row.request(courseId),
                        );
                        await action.click();
                        await expect(action.errorMessage).toHaveText(
                            messages.networkError,
                        );
                        await expect(action.button).toBeEnabled();
                        await expect(page).toHaveURL(coursePath);
                        return requests;
                    });

                await test.step("Restore the network and click the button again", async () => {
                    aborted.restore();
                    await action.click();
                    await action.expectResult();
                });
            },
        );
    }
});
