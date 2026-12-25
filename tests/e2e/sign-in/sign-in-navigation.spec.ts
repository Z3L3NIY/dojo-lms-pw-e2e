// plan: specs/sign-in.plan.md
import { expect, test } from "@fixtures";

test.describe("Opening the Sign In page", () => {
    test(
        "[E2E-0201] Sign-In page opens by link in header",
        { tag: ["@e2e", "@sign-in"] },
        async ({ page, signInPage, coursesPage }) => {
            await test.step("Open the courses page", async () => {
                await coursesPage.open();
            });

            await test.step("Click the sign-in link in the header", async () => {
                await coursesPage.header.locators.signInLink.click();

                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.heading).toBeVisible();
                await expect(signInPage.locators.signInButton).toBeVisible();
            });
        },
    );

    test(
        "[E2E-0202] Sign-In page opens by Sign Up page link",
        { tag: ["@e2e", "@sign-in"] },
        async ({ page, signInPage, signUpPage }) => {
            await test.step("Open the Sign Up page", async () => {
                await signUpPage.open();
            });

            await test.step("Click the sign-in link on the page", async () => {
                await signUpPage.locators.signInLink.click();

                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.heading).toBeVisible();
                await expect(signInPage.locators.signInButton).toBeVisible();
            });
        },
    );

    test(
        "[E2E-0209] Guest is redirected from Dashboard to Sign In",
        { tag: ["@e2e", "@sign-in"] },
        async ({ page, dashboardPage, signInPage }) => {
            await test.step("Open the dashboard as a guest", async () => {
                await dashboardPage.open();

                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.heading).toBeVisible();
            });
        },
    );
});
