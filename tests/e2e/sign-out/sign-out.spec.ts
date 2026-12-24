import { expect, test } from "@fixtures";

test.describe("Signing out", () => {
    test(
        "[E2E-0301] User can sign out",
        { tag: ["@e2e", "@sign-out"] },
        async ({ page, signedInStudent, dashboardPage, signInPage }) => {
            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(dashboardPage.header.locators.username).toHaveText(
                    signedInStudent.name,
                );
            });

            await test.step("Sign out", async () => {
                await dashboardPage.header.signOut();

                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.heading).toBeVisible();
            });

            await test.step("The header shows the guest links only", async () => {
                const header = signInPage.header.locators;
                await expect(header.signInLink).toBeVisible();
                await expect(header.signUpLink).toBeVisible();
                await expect(header.username).toBeHidden();
                await expect(header.signOutButton).toBeHidden();
                await expect(header.dashboardLink).toBeHidden();
            });
        },
    );

    test(
        "[E2E-0302] Signed-out user is redirected from Dashboard to Sign In",
        { tag: ["@e2e", "@sign-out"] },
        async ({ page, signedInStudent, dashboardPage, signInPage }) => {
            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(dashboardPage.header.locators.username).toHaveText(
                    signedInStudent.name,
                );
            });

            await test.step("Sign out", async () => {
                await dashboardPage.header.signOut();
                await expect(page).toHaveURL("/sign-in");
            });

            await test.step("Open the dashboard again", async () => {
                await dashboardPage.open();

                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.heading).toBeVisible();
            });
        },
    );
});
