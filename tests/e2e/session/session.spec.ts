import { DashboardPage } from "@pages";
import { test, expect } from "../../fixtures/fixtures";

test("Session survives reload", async ({
    page,
    signedInUser,
    dashboardPage,
}) => {
    await dashboardPage.open();
    await expect(dashboardPage.header.locators.username).toHaveText(
        signedInUser.name,
    );

    await page.reload();

    await expect(page).toHaveURL("/dashboard");
    await expect(dashboardPage.header.locators.username).toHaveText(
        signedInUser.name,
    );
});

test("Session survives opening new tab", async ({
    context,
    signedInUser,
    dashboardPage,
}) => {
    await dashboardPage.open();
    await expect(dashboardPage.header.locators.username).toHaveText(
        signedInUser.name,
    );

    const newTab = await context.newPage();
    const newDashboardPage = new DashboardPage(newTab);

    await newDashboardPage.open();

    await expect(newTab).toHaveURL("/dashboard");
    await expect(newDashboardPage.header.locators.username).toHaveText(
        signedInUser.name,
    );
});
