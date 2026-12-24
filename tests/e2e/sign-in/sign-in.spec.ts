import { seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("Successful sign-in", () => {
    test(
        "[E2E-0203] Sign in with valid Admin credentials",
        { tag: ["@e2e", "@sign-in"] },
        async ({ page, signInPage, dashboardPage }) => {
            await test.step("Sign in as the admin", async () => {
                await signInPage.open();
                await signInPage.signIn(seededUsers.admin);

                await expect(page).toHaveURL("/dashboard");
            });

            await test.step("The header shows the admin's name and links", async () => {
                const header = dashboardPage.header.locators;
                await expect(header.username).toHaveText("Адміністратор");
                await expect(header.dashboardLink).toBeVisible();
                await expect(header.manageCoursesLink).toBeVisible();
                await expect(header.signOutButton).toBeVisible();
            });
        },
    );

    test(
        "[E2E-0204] Pre-registered user can sign in",
        { tag: ["@e2e", "@sign-in"] },
        async ({ page, signInPage, registeredStudent, dashboardPage }) => {
            await test.step("Sign in as a registered student", async () => {
                await signInPage.open();
                await signInPage.signIn(registeredStudent);

                await expect(page).toHaveURL("/dashboard");
            });

            await test.step("The header shows the student's name and links", async () => {
                const header = dashboardPage.header.locators;
                await expect(header.username).toHaveText(
                    registeredStudent.name,
                );
                await expect(header.signOutButton).toBeVisible();
                await expect(header.dashboardLink).toBeVisible();
                await expect(header.signInLink).toBeHidden();
                await expect(header.signUpLink).toBeHidden();
                await expect(header.manageCoursesLink).toBeHidden();
            });

            await test.step("The dashboard greets the student", async () => {
                await expect(dashboardPage.locators.greeting).toContainText(
                    registeredStudent.name,
                );
            });
        },
    );

    test(
        "[E2E-0205] User can sign in with uppercase email",
        { tag: ["@e2e", "@sign-in"] },
        async ({ page, signInPage, dashboardPage, registeredStudent }) => {
            await test.step("Sign in with the email in upper case", async () => {
                await signInPage.open();
                await signInPage.signIn({
                    email: registeredStudent.email.toUpperCase(),
                    password: registeredStudent.password,
                });
            });

            await test.step("The dashboard opens", async () => {
                await expect(page).toHaveURL("/dashboard");
                await expect(dashboardPage.header.locators.username).toHaveText(
                    registeredStudent.name,
                );
            });
        },
    );
});
