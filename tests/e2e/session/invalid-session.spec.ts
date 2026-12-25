// plan: specs/session.plan.md
import { env } from "@config";
import { expect, test } from "@fixtures";

test.describe("Invalid session cookie in the browser", () => {
    test(
        "[E2E-0409] Browser with an invalid session cookie is treated as a guest",
        { tag: ["@e2e", "@session"] },
        async ({
            page,
            context,
            registeredStudent,
            dashboardPage,
            coursesPage,
            signInPage,
        }) => {
            const invalidToken = "a".repeat(64);

            await test.step("Put the invalid session cookie in the browser", async () => {
                await context.addCookies([
                    {
                        name: "dojo_session",
                        value: invalidToken,
                        url: env.BASE_URL,
                    },
                ]);
            });

            await test.step("Open `/dashboard`", async () => {
                // Without the cookie the app answers the same way: check that it was sent
                const requestPromise = page.waitForRequest(
                    (request) =>
                        new URL(request.url()).pathname === "/dashboard" &&
                        request.isNavigationRequest(),
                );
                await dashboardPage.open();
                const request = await requestPromise;

                expect(await request.headerValue("cookie")).toBe(
                    `dojo_session=${invalidToken}`,
                );
                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.heading).toBeVisible();

                const header = signInPage.header.locators;
                await expect(header.signInLink).toBeVisible();
                await expect(header.signUpLink).toBeVisible();
                await expect(header.signOutButton).toBeHidden();
                await expect(header.dashboardLink).toBeHidden();
            });

            await test.step("Open `/courses`", async () => {
                await coursesPage.open();

                await expect(page).toHaveURL("/courses");
                const header = coursesPage.header.locators;
                await expect(header.signInLink).toBeVisible();
                await expect(header.signUpLink).toBeVisible();
            });

            await test.step("Open `/sign-in`", async () => {
                await signInPage.open();

                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.emailInput).toBeVisible();
                await expect(signInPage.locators.passwordInput).toBeVisible();
            });

            await test.step("Sign in with the student's e-mail and password, using the button `Увійти` in the form", async () => {
                await signInPage.signIn(registeredStudent);

                await expect(page).toHaveURL("/dashboard");
                await expect(dashboardPage.header.locators.username).toHaveText(
                    registeredStudent.name,
                );
            });
        },
    );
});
