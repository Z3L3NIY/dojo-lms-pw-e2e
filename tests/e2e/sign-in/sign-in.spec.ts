import { env } from "../../../src/config/env.js";
import { test, expect } from "../../../src/fixtures/fixtures.js";

test("Sign-In page opens by link in header", async ({ page }) => {
    //open main page
    //click Sign In
    //wait page to load
    //check locators
    await page.goto("/sign-in");

    await expect(page).toHaveTitle("Dojo LMS Lite");
});

test("Admin can sign in", async ({ page, signInPage, headerComponent }) => {
    await signInPage.open();
    await signInPage.signIn({
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
    });

    await expect(page).toHaveURL("/dashboard");
    await expect(headerComponent.locators.username).toHaveText("Адміністратор");
    await expect(headerComponent.locators.dashboardLink).toBeVisible();
    await expect(headerComponent.locators.manageCoursesLink).toBeVisible();
    await expect(headerComponent.locators.signOutButton).toBeVisible();
});

test("Sign-In with empty fields is blocked", async ({
    page,
    signInPage,
    headerComponent,
}) => {
    await signInPage.open();
    await signInPage.signIn({ email: "", password: "" });

    await expect(page).toHaveURL("/sign-in");
    const { emailInput, passwordInput } = signInPage.locators;
    await expect(emailInput).toBeFocused();
    await expect(emailInput).toHaveJSProperty("validity.valueMissing", true);
    await expect(passwordInput).toHaveJSProperty("validity.valueMissing", true);
    await expect(headerComponent.locators.signInLink).toBeVisible();
});

//sign in with existing (pre-created) user

//The "Уже маєте обліковий запис? Увійти" link goes to /sign-in.

//The header Увійти goes to the right page
