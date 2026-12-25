// plan: specs/sign-up.plan.md
import { expect, test } from "@fixtures";

test.describe("Opening the Sign Up page", () => {
    test(
        "[E2E-0101] Sign Up page opens by header link",
        { tag: ["@e2e", "@sign-up"] },
        async ({ page, signUpPage, coursesPage }) => {
            await test.step("Open the courses page", async () => {
                await coursesPage.open();
            });

            await test.step("Click the sign-up link in the header", async () => {
                await coursesPage.header.locators.signUpLink.click();

                await expect(page).toHaveURL("/sign-up");
                await expect(signUpPage.locators.heading).toBeVisible();
                await expect(signUpPage.locators.signUpButton).toBeVisible();
            });
        },
    );

    test(
        "[E2E-0102] Sign Up page opens by Sign In page link",
        { tag: ["@e2e", "@sign-up"] },
        async ({ page, signUpPage, signInPage }) => {
            await test.step("Open the Sign In page", async () => {
                await signInPage.open();
            });

            await test.step("Click the sign-up link on the page", async () => {
                await signInPage.locators.signUpLink.click();

                await expect(page).toHaveURL("/sign-up");
                await expect(signUpPage.locators.heading).toBeVisible();
                await expect(signUpPage.locators.signUpButton).toBeVisible();
            });
        },
    );
});
