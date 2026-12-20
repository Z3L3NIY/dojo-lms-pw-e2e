import { test, expect } from "../../../src/fixtures/fixtures.js";

test("User can sign out", async ({
    page,
    signedInUser,
    dashboardPage,
    signInPage,
    headerComponent,
}) => {
    await dashboardPage.open();
    await expect(headerComponent.locators.username).toHaveText(
        signedInUser.name,
    );

    await headerComponent.locators.signOutButton.click();

    await expect(page).toHaveURL("/sign-in");
    await expect(signInPage.locators.heading).toBeVisible();
    await expect(headerComponent.locators.signInLink).toBeVisible();
    await expect(headerComponent.locators.signUpLink).toBeVisible();
    await expect(headerComponent.locators.username).toBeHidden();
    await expect(headerComponent.locators.signOutButton).toBeHidden();
    await expect(headerComponent.locators.dashboardLink).toBeHidden();
});

test("Signed-out user is redirected from Dashboard to Sign In", async ({
    page,
    signedInUser,
    dashboardPage,
    signInPage,
    headerComponent,
}) => {
    await dashboardPage.open();
    await expect(headerComponent.locators.username).toHaveText(
        signedInUser.name,
    );
    await headerComponent.locators.signOutButton.click();
    await expect(page).toHaveURL("/sign-in");

    await dashboardPage.open();

    await expect(page).toHaveURL("/sign-in");
    await expect(signInPage.locators.heading).toBeVisible();
});
