import { expect, test } from "@fixtures";

test("Session survives reload", async ({
    page,
    signedInStudent,
    dashboardPage,
}) => {
    await dashboardPage.open();
    await expect(dashboardPage.header.locators.username).toHaveText(
        signedInStudent.name,
    );

    await page.reload();

    await expect(page).toHaveURL("/dashboard");
    await expect(dashboardPage.header.locators.username).toHaveText(
        signedInStudent.name,
    );
});

test("Session survives opening new tab", async ({
    signedInStudent,
    dashboardPage,
    openNewTab,
}) => {
    await dashboardPage.open();
    await expect(dashboardPage.header.locators.username).toHaveText(
        signedInStudent.name,
    );

    const newTab = await openNewTab();
    await newTab.dashboardPage.open();

    await expect(newTab.page).toHaveURL("/dashboard");
    await expect(newTab.dashboardPage.header.locators.username).toHaveText(
        signedInStudent.name,
    );
});
