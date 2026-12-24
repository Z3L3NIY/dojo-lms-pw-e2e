import { env } from "@config";
import { test, expect } from "../../fixtures/fixtures";
import {
    clientValidationCases,
    INVALID_CREDENTIALS_ERROR,
    serverValidationCases,
} from "./sign-in.data";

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

test("Sign in with valid Admin credentials", async ({
    page,
    signInPage,
    headerComponent,
}) => {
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

test("Pre-registered user can sign in", async ({
    page,
    signInPage,
    headerComponent,
    registeredUser,
    dashboardPage,
}) => {
    await signInPage.open();
    await signInPage.signIn(registeredUser);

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
    registeredUser,
}) => {
    await signInPage.open();
    await signInPage.signIn({
        email: registeredUser.email.toUpperCase(),
        password: registeredUser.password,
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

    await expect(signInPage.locators.errorMessage).toHaveText(
        INVALID_CREDENTIALS_ERROR,
    );
    await expect(page).toHaveURL("/sign-in");
    await expect(headerComponent.locators.signInLink).toBeVisible();
});

test("Sign-in with unregistered email is rejected", async ({
    page,
    signInPage,
    headerComponent,
    unregisteredUser,
}) => {
    await signInPage.open();
    await signInPage.signIn(unregisteredUser);

    await expect(signInPage.locators.errorMessage).toHaveText(
        INVALID_CREDENTIALS_ERROR,
    );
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
        test(title, async ({ page, signInPage, unregisteredUser }) => {
            await signInPage.open();
            await signInPage.signIn({ ...unregisteredUser, ...overrides });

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
            async ({ page, signInPage, headerComponent, unregisteredUser }) => {
                await signInPage.open();
                await signInPage.signIn({ ...unregisteredUser, ...overrides });

                await expect(signInPage.locators.errorMessage).toHaveText(
                    error,
                );
                await expect(page).toHaveURL("/sign-in");
                await expect(headerComponent.locators.signInLink).toBeVisible();
            },
        );
    }
});

test("Sign-in is blocked after 20 attempts with the same email", async ({
    page,
    signInPage,
    userController,
    unregisteredUser,
}) => {
    const { email, password } = unregisteredUser;
    for (let attempt = 1; attempt <= 20; attempt++) {
        const response = await userController.signInRequest({
            email,
            password,
        });
        expect(response.status(), `attempt ${attempt}`).toBe(401);
    }

    await signInPage.open();
    await signInPage.signIn({ email, password });

    await expect(signInPage.locators.errorMessage).toHaveText(
        "Забагато спроб. Повторіть через 15 хвилин",
    );
    await expect(page).toHaveURL("/sign-in");
});
