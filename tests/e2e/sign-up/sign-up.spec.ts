import { messages } from "@data";
import { test, expect } from "../../fixtures/fixtures";
import { clientValidationCases, serverValidationCases } from "./sign-up.data";

test("Sign Up page opens by header link", async ({
    page,
    headerComponent,
    signUpPage,
    coursesPage,
}) => {
    await coursesPage.open();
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
    await signInPage.open();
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
    unregisteredUser,
}) => {
    await signUpPage.open();
    await signUpPage.signUp(unregisteredUser);

    await expect(page).toHaveURL("/dashboard");
    await expect(headerComponent.locators.username).toHaveText(
        unregisteredUser.name,
    );
    await expect(headerComponent.locators.signOutButton).toBeVisible();
    await expect(headerComponent.locators.dashboardLink).toBeVisible();
    await expect(headerComponent.locators.signInLink).toBeHidden();
    await expect(headerComponent.locators.signUpLink).toBeHidden();
    await expect(headerComponent.locators.manageCoursesLink).toBeHidden();
    await expect(dashboardPage.locators.greeting).toContainText(
        unregisteredUser.name,
    );
});

test("Sign-up with minimal lengths name (2) and password (8)", async ({
    page,
    signUpPage,
    headerComponent,
    unregisteredUser,
}) => {
    const shortestName = "Ян";
    const shortestPassword = "Temp123!";

    await signUpPage.open();
    await signUpPage.signUp({
        ...unregisteredUser,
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
        test(title, async ({ page, signUpPage, unregisteredUser }) => {
            await signUpPage.open();
            await signUpPage.signUp({ ...unregisteredUser, ...overrides });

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
            async ({ page, signUpPage, headerComponent, unregisteredUser }) => {
                await signUpPage.open();
                await signUpPage.signUp({ ...unregisteredUser, ...overrides });

                await expect(signUpPage.locators.errorMessage).toHaveText(
                    error,
                );
                await expect(page).toHaveURL("/sign-up");
                await expect(headerComponent.locators.signInLink).toBeVisible();
            },
        );
    }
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

    await expect(signUpPage.locators.errorMessage).toHaveText(
        messages.emailTaken,
    );
    await expect(page).toHaveURL("/sign-up");
    await expect(headerComponent.locators.signInLink).toBeVisible();
});
