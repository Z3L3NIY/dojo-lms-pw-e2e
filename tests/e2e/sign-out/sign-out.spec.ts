import { test, expect } from "../../fixtures/fixtures";

test("User can sign out", async ({
    page,
    signedInUser,
    dashboardPage,
    signInPage,
}) => {
    await dashboardPage.open();
    await expect(dashboardPage.header.locators.username).toHaveText(
        signedInUser.name,
    );

    await dashboardPage.header.signOut();

    await expect(page).toHaveURL("/sign-in");
    await expect(signInPage.locators.heading).toBeVisible();
    await expect(signInPage.header.locators.signInLink).toBeVisible();
    await expect(signInPage.header.locators.signUpLink).toBeVisible();
    await expect(signInPage.header.locators.username).toBeHidden();
    await expect(signInPage.header.locators.signOutButton).toBeHidden();
    await expect(signInPage.header.locators.dashboardLink).toBeHidden();
});

test("Signed-out user is redirected from Dashboard to Sign In", async ({
    page,
    signedInUser,
    dashboardPage,
    signInPage,
}) => {
    await dashboardPage.open();
    await expect(dashboardPage.header.locators.username).toHaveText(
        signedInUser.name,
    );
    await dashboardPage.header.signOut();
    await expect(page).toHaveURL("/sign-in");

    await dashboardPage.open();

    await expect(page).toHaveURL("/sign-in");
    await expect(signInPage.locators.heading).toBeVisible();
});
