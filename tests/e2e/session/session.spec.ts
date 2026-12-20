import { HeaderComponent } from "../../../src/components/HeaderComponent/HeaderComponent.js";
import { test, expect } from "../../../src/fixtures/fixtures.js";
import { DashboardPage } from "../../../src/pages/DashboardPage/DashboardPage.js";

test("Session survives reload", async ({
    page,
    signedInUser,
    dashboardPage,
    headerComponent,
}) => {
    await dashboardPage.open();
    await expect(headerComponent.locators.username).toHaveText(
        signedInUser.name,
    );

    await page.reload();

    await expect(page).toHaveURL("/dashboard");
    await expect(headerComponent.locators.username).toHaveText(
        signedInUser.name,
    );
});

test("Session survives opening new tab", async ({
    context,
    signedInUser,
    dashboardPage,
    headerComponent,
}) => {
    await dashboardPage.open();
    await expect(headerComponent.locators.username).toHaveText(
        signedInUser.name,
    );

    const newTab = await context.newPage();
    const newDashboardPage = new DashboardPage(newTab);
    const newHeaderComponent = new HeaderComponent(newTab);

    await newDashboardPage.open();

    await expect(newTab).toHaveURL("/dashboard");
    await expect(newHeaderComponent.locators.username).toHaveText(
        signedInUser.name,
    );
});
