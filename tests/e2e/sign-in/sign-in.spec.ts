import { messages, seededUsers } from "@data";
import { expect, test } from "@fixtures";
import { clientValidationCases, serverValidationCases } from "./sign-in.data";

test("Sign-In page opens by link in header", async ({
    page,
    signInPage,
    coursesPage,
}) => {
    await coursesPage.open();
    await coursesPage.header.locators.signInLink.click();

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
    dashboardPage,
}) => {
    await signInPage.open();
    await signInPage.signIn(seededUsers.admin);

    await expect(page).toHaveURL("/dashboard");
    await expect(dashboardPage.header.locators.username).toHaveText(
        "Адміністратор",
    );
    await expect(dashboardPage.header.locators.dashboardLink).toBeVisible();
    await expect(dashboardPage.header.locators.manageCoursesLink).toBeVisible();
    await expect(dashboardPage.header.locators.signOutButton).toBeVisible();
});

test("Pre-registered user can sign in", async ({
    page,
    signInPage,
    registeredStudent,
    dashboardPage,
}) => {
    await signInPage.open();
    await signInPage.signIn(registeredStudent);

    await expect(page).toHaveURL("/dashboard");
    await expect(dashboardPage.header.locators.username).toHaveText(
        registeredStudent.name,
    );
    await expect(dashboardPage.header.locators.signOutButton).toBeVisible();
    await expect(dashboardPage.header.locators.dashboardLink).toBeVisible();
    await expect(dashboardPage.header.locators.signInLink).toBeHidden();
    await expect(dashboardPage.header.locators.signUpLink).toBeHidden();
    await expect(dashboardPage.header.locators.manageCoursesLink).toBeHidden();
    await expect(dashboardPage.locators.greeting).toContainText(
        registeredStudent.name,
    );
});

test("User can sign in with uppercase email", async ({
    page,
    signInPage,
    dashboardPage,
    registeredStudent,
}) => {
    await signInPage.open();
    await signInPage.signIn({
        email: registeredStudent.email.toUpperCase(),
        password: registeredStudent.password,
    });

    await expect(page).toHaveURL("/dashboard");
    await expect(dashboardPage.header.locators.username).toHaveText(
        registeredStudent.name,
    );
});

test("Sign-in with wrong password is rejected", async ({
    page,
    signInPage,
    registeredStudent,
}) => {
    await signInPage.open();
    await signInPage.signIn({
        email: registeredStudent.email,
        password: "Wrong1234!",
    });

    await expect(signInPage.locators.errorMessage).toHaveText(
        messages.invalidCredentials,
    );
    await expect(page).toHaveURL("/sign-in");
    await expect(signInPage.header.locators.signInLink).toBeVisible();
});

test("Sign-in with unregistered email is rejected", async ({
    page,
    signInPage,
    unregisteredStudent,
}) => {
    await signInPage.open();
    await signInPage.signIn(unregisteredStudent);

    await expect(signInPage.locators.errorMessage).toHaveText(
        messages.invalidCredentials,
    );
    await expect(page).toHaveURL("/sign-in");
    await expect(signInPage.header.locators.signInLink).toBeVisible();
});

test("Signed-in user is redirected from Sign In to Dashboard", async ({
    page,
    signedInStudent,
    signInPage,
    dashboardPage,
}) => {
    await signInPage.open();

    await expect(page).toHaveURL("/dashboard");
    await expect(dashboardPage.header.locators.username).toHaveText(
        signedInStudent.name,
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
        test(title, async ({ page, signInPage, unregisteredStudent }) => {
            await signInPage.open();
            await signInPage.signIn({ ...unregisteredStudent, ...overrides });

            const input = signInPage.locators[`${invalidField}Input`];

            await expect(input).toBeFocused();
            await expect(input).toHaveJSProperty("validity.valid", false);
            await expect(page).toHaveURL("/sign-in");
        });
    }
});

test.describe("Server validation", () => {
    for (const { title, overrides, error } of serverValidationCases) {
        test(title, async ({ page, signInPage, unregisteredStudent }) => {
            await signInPage.open();
            await signInPage.signIn({ ...unregisteredStudent, ...overrides });

            await expect(signInPage.locators.errorMessage).toHaveText(error);
            await expect(page).toHaveURL("/sign-in");
            await expect(signInPage.header.locators.signInLink).toBeVisible();
        });
    }
});

test("Sign-in is blocked after 20 attempts with the same email", async ({
    page,
    signInPage,
    guestApi,
    unregisteredStudent,
}) => {
    const { email, password } = unregisteredStudent;
    for (let attempt = 1; attempt <= 20; attempt++) {
        const response = await guestApi.users.signInRequest({
            email,
            password,
        });
        expect(response.status(), `attempt ${attempt}`).toBe(401);
    }

    await signInPage.open();
    await signInPage.signIn({ email, password });

    await expect(signInPage.locators.errorMessage).toHaveText(
        messages.tooManyAttempts,
    );
    await expect(page).toHaveURL("/sign-in");
});
