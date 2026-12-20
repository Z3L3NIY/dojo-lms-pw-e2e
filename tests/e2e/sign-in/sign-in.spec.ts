import { env } from "../../../src/config/env.js";
import { test, expect } from "../../../src/fixtures/fixtures.js";

test("Sign-In page opens by link in header", async ({
    page,
    headerComponent,
    signInPage,
    coursesPage,
}) => {
    await coursesPage.open();
    await headerComponent.locators.signInLink.click();

    await expect(page).toHaveURL("/sign-in");
    await expect(signInPage.locators.heading).toBeVisible();
    await expect(signInPage.locators.signInButton).toBeVisible();
});

test("Sign-In page opens by Sign Up page link", async ({
    page,
    signInPage,
    signUpPage,
}) => {
    await signUpPage.open();
    await signUpPage.locators.signInLink.click();

    await expect(page).toHaveURL("/sign-in");
    await expect(signInPage.locators.heading).toBeVisible();
    await expect(signInPage.locators.signInButton).toBeVisible();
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

test("Pre-registered user can sign in", async ({
    page,
    signInPage,
    headerComponent,
    userToSignUp,
    registeredUser,
    dashboardPage,
}) => {
    await signInPage.open();
    await signInPage.signIn(userToSignUp);

    await expect(page).toHaveURL("/dashboard");
    await expect(headerComponent.locators.username).toHaveText(
        userToSignUp.name,
    );
    await expect(headerComponent.locators.signOutButton).toBeVisible();
    await expect(headerComponent.locators.dashboardLink).toBeVisible();
    await expect(headerComponent.locators.signInLink).toBeHidden();
    await expect(headerComponent.locators.signUpLink).toBeHidden();
    await expect(headerComponent.locators.manageCoursesLink).toBeHidden();
    await expect(dashboardPage.locators.greeting).toContainText(
        userToSignUp.name,
    );
});

// Registered email with wrong password
// Unregistered email
// Signed-in user opens /sign-in
// Guest opens /dashboard
// Email typed in uppercase
