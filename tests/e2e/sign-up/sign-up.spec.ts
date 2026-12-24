import { messages } from "@data";
import { expect, test } from "@fixtures";
import { clientValidationCases, serverValidationCases } from "./sign-up.data";

test("Sign Up page opens by header link", async ({
    page,
    signUpPage,
    coursesPage,
}) => {
    await coursesPage.open();
    await coursesPage.header.locators.signUpLink.click();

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
    unregisteredStudent,
    cleanup,
}) => {
    await signUpPage.open();
    const userId = await signUpPage.signUp(unregisteredStudent);
    cleanup.addUser(userId);

    await expect(page).toHaveURL("/dashboard");
    await expect(dashboardPage.header.locators.username).toHaveText(
        unregisteredStudent.name,
    );
    await expect(dashboardPage.header.locators.signOutButton).toBeVisible();
    await expect(dashboardPage.header.locators.dashboardLink).toBeVisible();
    await expect(dashboardPage.header.locators.signInLink).toBeHidden();
    await expect(dashboardPage.header.locators.signUpLink).toBeHidden();
    await expect(dashboardPage.header.locators.manageCoursesLink).toBeHidden();
    await expect(dashboardPage.locators.greeting).toContainText(
        unregisteredStudent.name,
    );
});

test("Sign-up with minimal lengths name (2) and password (8)", async ({
    page,
    signUpPage,
    dashboardPage,
    unregisteredStudent,
    cleanup,
}) => {
    const shortestName = "Ян";
    const shortestPassword = "Temp123!";

    await signUpPage.open();
    const userId = await signUpPage.signUp({
        ...unregisteredStudent,
        name: shortestName,
        password: shortestPassword,
    });
    cleanup.addUser(userId);

    await expect(page).toHaveURL("/dashboard");
    await expect(dashboardPage.header.locators.username).toHaveText(
        shortestName,
    );
});

test("Signed-in user is redirected from Sign Up to Dashboard", async ({
    page,
    signedInStudent,
    signUpPage,
    dashboardPage,
}) => {
    await signUpPage.open();

    await expect(page).toHaveURL("/dashboard");
    await expect(dashboardPage.header.locators.username).toHaveText(
        signedInStudent.name,
    );
});

test.describe("Browser validation", () => {
    for (const { title, overrides, invalidField } of clientValidationCases) {
        test(title, async ({ page, signUpPage, unregisteredStudent }) => {
            await signUpPage.open();
            await signUpPage.attemptSignUp({
                ...unregisteredStudent,
                ...overrides,
            });

            const input = signUpPage.locators[`${invalidField}Input`];

            await expect(input).toBeFocused();
            await expect(input).toHaveJSProperty("validity.valid", false);
            await expect(page).toHaveURL("/sign-up");
        });
    }
});

test.describe("Server validation", () => {
    for (const { title, overrides, error } of serverValidationCases) {
        test(title, async ({ page, signUpPage, unregisteredStudent }) => {
            await signUpPage.open();
            await signUpPage.attemptSignUp({
                ...unregisteredStudent,
                ...overrides,
            });

            await expect(signUpPage.locators.errorMessage).toHaveText(error);
            await expect(page).toHaveURL("/sign-up");
            await expect(signUpPage.header.locators.signInLink).toBeVisible();
        });
    }
});

test("User with duplicate email can not be signed up", async ({
    page,
    registeredStudent,
    signUpPage,
}) => {
    await signUpPage.open();
    await signUpPage.attemptSignUp({
        name: "Another student",
        email: registeredStudent.email,
        password: "Another1234!",
    });

    await expect(signUpPage.locators.errorMessage).toHaveText(
        messages.emailTaken,
    );
    await expect(page).toHaveURL("/sign-up");
    await expect(signUpPage.header.locators.signInLink).toBeVisible();
});
