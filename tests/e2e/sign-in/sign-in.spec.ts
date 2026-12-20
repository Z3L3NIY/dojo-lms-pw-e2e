import { env } from "../../../src/config/env.js";
import { UserController } from "../../../src/controllers/UserController.js";
import { test, expect } from "../../../src/fixtures/fixtures.js";
import {
    clientValidationCases,
    INVALID_CREDENTIALS_ERROR,
    serverValidationCases,
} from "./sign-in.data.js";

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
        registeredUser.name,
    );
    await expect(headerComponent.locators.signOutButton).toBeVisible();
    await expect(headerComponent.locators.dashboardLink).toBeVisible();
    await expect(headerComponent.locators.signInLink).toBeHidden();
    await expect(headerComponent.locators.signUpLink).toBeHidden();
    await expect(headerComponent.locators.manageCoursesLink).toBeHidden();
    await expect(dashboardPage.locators.greeting).toContainText(
        registeredUser.name,
    );
});

test("User can sign in with uppercase email", async ({
    page,
    signInPage,
    headerComponent,
    userToSignUp,
    registeredUser,
}) => {
    await signInPage.open();
    await signInPage.signIn({
        email: registeredUser.email.toUpperCase(),
        password: userToSignUp.password,
    });

    await expect(page).toHaveURL("/dashboard");
    await expect(headerComponent.locators.username).toHaveText(
        registeredUser.name,
    );
});

test("Sign-in with wrong password is rejected", async ({
    page,
    signInPage,
    headerComponent,
    registeredUser,
}) => {
    await signInPage.open();
    await signInPage.signIn({
        email: registeredUser.email,
        password: "Wrong1234!",
    });

    await expect(page.getByText(INVALID_CREDENTIALS_ERROR)).toBeVisible();
    await expect(page).toHaveURL("/sign-in");
    await expect(headerComponent.locators.signInLink).toBeVisible();
});

test("Sign-in with unregistered email is rejected", async ({
    page,
    signInPage,
    headerComponent,
    userToSignUp,
}) => {
    await signInPage.open();
    await signInPage.signIn(userToSignUp);

    await expect(page.getByText(INVALID_CREDENTIALS_ERROR)).toBeVisible();
    await expect(page).toHaveURL("/sign-in");
    await expect(headerComponent.locators.signInLink).toBeVisible();
});

test("Signed-in user is redirected from Sign In to Dashboard", async ({
    page,
    signedInUser,
    signInPage,
    headerComponent,
}) => {
    await signInPage.open();

    await expect(page).toHaveURL("/dashboard");
    await expect(headerComponent.locators.username).toHaveText(
        signedInUser.name,
    );
});

test("Guest is redirected from Dashboard to Sign In", async ({
    page,
    dashboardPage,
    signInPage,
}) => {
    await dashboardPage.open();

    await expect(page).toHaveURL("/sign-in");
    await expect(signInPage.locators.heading).toBeVisible();
});

test.describe("Browser validation", () => {
    for (const { title, overrides, invalidField } of clientValidationCases) {
        test(title, async ({ page, signInPage, userToSignUp }) => {
            await signInPage.open();
            await signInPage.signIn({ ...userToSignUp, ...overrides });

            const input = signInPage.locators[`${invalidField}Input`];

            await expect(input).toBeFocused();
            await expect(input).toHaveJSProperty("validity.valid", false);
            await expect(page).toHaveURL("/sign-in");
        });
    }
});

test.describe("Server validation", () => {
    for (const { title, overrides, error } of serverValidationCases) {
        test(
            title,
            async ({ page, signInPage, headerComponent, userToSignUp }) => {
                await signInPage.open();
                await signInPage.signIn({ ...userToSignUp, ...overrides });

                await expect(page.getByText(error)).toBeVisible();
                await expect(page).toHaveURL("/sign-in");
                await expect(headerComponent.locators.signInLink).toBeVisible();
            },
        );
    }
});

test("Sign-in is blocked after 20 attempts with the same email", async ({
    page,
    request,
    signInPage,
    userToSignUp,
}) => {
    const { email, password } = userToSignUp;
    const userController = new UserController(request);
    for (let attempt = 1; attempt <= 20; attempt++) {
        const response = await userController.signIn({ email, password });
        expect(response.status(), `attempt ${attempt}`).toBe(401);
    }

    await signInPage.open();
    await signInPage.signIn({ email, password });

    await expect(
        page.getByText("Забагато спроб. Повторіть через 15 хвилин"),
    ).toBeVisible();
    await expect(page).toHaveURL("/sign-in");
});
