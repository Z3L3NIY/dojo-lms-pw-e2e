import { expect, test } from "@fixtures";

test.describe("Signing out", () => {
    test(
        "[E2E-0301] User can sign out",
        { tag: ["@e2e", "@sign-out"] },
        async ({
            page,
            signedInStudent,
            dashboardPage,
            signInPage,
            openBrowserAs,
        }) => {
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

            await test.step("The old session no longer opens the dashboard", async () => {
                const oldSession = await openBrowserAs(signedInStudent);
                await oldSession.dashboardPage.open();

                await expect(oldSession.page).toHaveURL("/sign-in");
            });
        },
    );
});
