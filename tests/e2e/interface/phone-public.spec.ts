// plan: specs/interface.plan.md
import type { Locator } from "@playwright/test";
import { messages } from "@data";
import { expect, test, type PageObjects } from "@fixtures";
import { missingPage, phoneViewport } from "./interface.data";

type Course = { courseId: string; title: string };

type PublicPage = {
    open: () => Promise<unknown>;
    heading: Locator;
    headingText: string;
};

const publicCases = [
    {
        testId: "E2E-1943",
        title: "Catalog fits a phone",
        publicPage: (
            { coursesPage }: PageObjects,
            course: Course,
        ): PublicPage => ({
            open: () => coursesPage.openWithSearch(course.title),
            heading: coursesPage.locators.heading,
            headingText: "Курси",
        }),
    },
    {
        testId: "E2E-1944",
        title: "Course page fits a phone",
        publicPage: (
            { coursePage }: PageObjects,
            course: Course,
        ): PublicPage => ({
            open: () => coursePage.openById(course.courseId),
            heading: coursePage.locators.courseTitle,
            headingText: course.title,
        }),
    },
    {
        testId: "E2E-1945",
        title: "Sign-in page fits a phone",
        publicPage: ({ signInPage }: PageObjects): PublicPage => ({
            open: () => signInPage.open(),
            heading: signInPage.locators.heading,
            headingText: "Увійти до навчання",
        }),
    },
    {
        testId: "E2E-1946",
        title: "Sign-up page fits a phone",
        publicPage: ({ signUpPage }: PageObjects): PublicPage => ({
            open: () => signUpPage.open(),
            heading: signUpPage.locators.heading,
            headingText: "Створити обліковий запис",
        }),
    },
    {
        testId: "E2E-1947",
        title: "404 page fits a phone",
        publicPage: ({ notFoundPage }: PageObjects): PublicPage => ({
            open: () => notFoundPage.open(),
            heading: notFoundPage.locators.heading,
            headingText: messages.pageNotFound,
        }),
    },
];

test.describe("Public pages at phone width", () => {
    test.use({
        viewport: phoneViewport,
        ignoredConsoleErrors: [[missingPage(/\/nope$/)], { scope: "test" }],
    });

    for (const row of publicCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({ createCourse, pageObjects }) => {
                const course =
                    await test.step("Create a course with one chapter", () =>
                        createCourse({}));

                const publicPage = row.publicPage(pageObjects, course);
                const { header } = pageObjects.coursesPage;

                await test.step("Open the page", async () => {
                    await publicPage.open();
                    await expect(publicPage.heading).toHaveText(
                        publicPage.headingText,
                    );
                    await expect(publicPage.heading).toBeVisible();
                    await expect
                        .poll(() =>
                            pageObjects.coursesPage.horizontalOverflow(),
                        )
                        .toBeLessThanOrEqual(0);
                    await expect(header.locators.brandLink).toBeInViewport({
                        ratio: 1,
                    });
                    await expect(header.locators.coursesLink).toBeInViewport({
                        ratio: 1,
                    });
                    await expect(header.locators.signInLink).toBeInViewport({
                        ratio: 1,
                    });
                    await expect(header.locators.signUpLink).toBeInViewport({
                        ratio: 1,
                    });
                });
            },
        );
    }

    // Known issue B19: a long word without spaces makes the page scroll sideways
    test.fail(
        "[E2E-1971] A long word in a course title doesn't widen the page",
        { tag: ["@e2e", "@interface"] },
        async ({ createCustomCourse, coursePage }) => {
            const title = "щ".repeat(40);

            const { courseId } =
                await test.step("Create a course with a long word as its title", () =>
                    createCustomCourse({ title }));

            await test.step("Open the course page", async () => {
                await coursePage.openById(courseId);
                await expect(coursePage.locators.courseTitle).toHaveText(title);
                await expect
                    .poll(() => coursePage.horizontalOverflow())
                    .toBeLessThanOrEqual(0);
            });
        },
    );
});
