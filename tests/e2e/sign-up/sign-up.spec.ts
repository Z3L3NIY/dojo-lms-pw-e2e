import { HeaderComponent } from "../../../src/components/HeaderComponent/HeaderComponent.js";
import { test, expect } from "../../../src/fixtures/fixtures.js";
import {
    clientValidationCases,
    serverValidationCases,
} from "./sign-up.data.js";

test("Sign Up page opens by header link", async ({
    page,
    headerComponent,
    signUpPage,
}) => {
    await page.goto("/courses");
    await headerComponent.locators.signUpLink.click();

    await expect(page).toHaveURL("/sign-up");
    await expect(signUpPage.locators.heading).toBeVisible();
    await expect(signUpPage.locators.signUpButton).toBeVisible();
});

test("Sign Up page opens by Sign In page link", async ({
    page,
    signUpPage,
    signInPage,
}) => {
    await page.goto("/sign-in");
    await signInPage.locators.signUpLink.click();

    await expect(page).toHaveURL("/sign-up");
    await expect(signUpPage.locators.heading).toBeVisible();
    await expect(signUpPage.locators.signUpButton).toBeVisible();
});

test("Sign-up with valid name, email and password", async ({
    page,
    signUpPage,
    dashboardPage,
    headerComponent,
    userToSignUp,
}) => {
    await signUpPage.open();
    await signUpPage.signUp(userToSignUp);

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

test("Sign-up with 2-character name and 8-character password", async ({
    page,
    signUpPage,
    headerComponent,
    userToSignUp,
}) => {
    const shortestName = "Ян";
    const shortestPassword = "Temp123!";

    await signUpPage.open();
    await signUpPage.signUp({
        ...userToSignUp,
        name: shortestName,
        password: shortestPassword,
    });

    await expect(page).toHaveURL("/dashboard");
    await expect(headerComponent.locators.username).toHaveText(shortestName);
});

test("Signed-in user is redirected from Sign Up to Dashboard", async ({
    page,
    signedInUser,
    signUpPage,
    headerComponent,
}) => {
    await signUpPage.open();

    await expect(page).toHaveURL("/dashboard");
    await expect(headerComponent.locators.username).toHaveText(
        signedInUser.name,
    );
});

test.describe("Browser validation", () => {
    for (const { title, overrides, invalidField } of clientValidationCases) {
        test(title, async ({ page, signUpPage, userToSignUp }) => {
            await signUpPage.open();
            await signUpPage.signUp({ ...userToSignUp, ...overrides });

            const input = signUpPage.locators[`${invalidField}Input`];

            await expect(input).toBeFocused();
            await expect(input).toHaveJSProperty("validity.valid", false);
            await expect(page).toHaveURL("/sign-up");
        });
    }
});

test.describe("Server validation", () => {
    for (const { title, overrides, error } of serverValidationCases) {
        test(
            title,
            async ({ page, signUpPage, headerComponent, userToSignUp }) => {
                await signUpPage.open();
                await signUpPage.signUp({ ...userToSignUp, ...overrides });

                await expect(page.getByText(error)).toBeVisible();
                await expect(page).toHaveURL("/sign-up");
                await expect(headerComponent.locators.signInLink).toBeVisible();
            },
        );
    }
});

test("Session survives reload", async ({
    page,
    signUpPage,
    headerComponent,
    userToSignUp,
}) => {
    await signUpPage.open();
    await signUpPage.signUp(userToSignUp);
    await expect(page).toHaveURL("/dashboard");

    await page.reload();

    await expect(page).toHaveURL("/dashboard");
    await expect(headerComponent.locators.username).toHaveText(
        userToSignUp.name,
    );
});

test("Session survives opening new tab", async ({
    page,
    context,
    signUpPage,
    userToSignUp,
}) => {
    await signUpPage.open();
    await signUpPage.signUp(userToSignUp);
    await expect(page).toHaveURL("/dashboard");

    const newTab = await context.newPage();
    await newTab.goto("/dashboard");

    await expect(newTab).toHaveURL("/dashboard");
    await expect(new HeaderComponent(newTab).locators.username).toHaveText(
        userToSignUp.name,
    );
});

test("User with duplicate email can not be signed up", async ({
    page,
    registeredUser,
    signUpPage,
    headerComponent,
}) => {
    await signUpPage.open();
    await signUpPage.signUp({
        name: "Another student",
        email: registeredUser.email,
        password: "Another1234!",
    });

    await expect(page.getByText("Цей email уже зареєстровано")).toBeVisible();
    await expect(page).toHaveURL("/sign-up");
    await expect(headerComponent.locators.signInLink).toBeVisible();
});

test("User with uppercase duplicate email can not be signed up", async ({
    page,
    registeredUser,
    signUpPage,
    headerComponent,
}) => {
    await signUpPage.open();
    await signUpPage.signUp({
        name: "Another student",
        email: registeredUser.email.toUpperCase(),
        password: "Another1234!",
    });

    await expect(page.getByText("Цей email уже зареєстровано")).toBeVisible();
    await expect(page).toHaveURL("/sign-up");
    await expect(headerComponent.locators.signInLink).toBeVisible();
});
