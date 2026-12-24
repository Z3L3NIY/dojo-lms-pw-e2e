import { expect, test } from "@fixtures";

test.describe("Session persistence", () => {
    test(
        "[E2E-0401] Session survives reload",
        { tag: ["@e2e", "@session"] },
        async ({ page, signedInStudent, dashboardPage }) => {
            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(dashboardPage.header.locators.username).toHaveText(
                    signedInStudent.name,
                );
            });

            await test.step("Reload the page", async () => {
                await page.reload();

                await expect(page).toHaveURL("/dashboard");
                await expect(dashboardPage.header.locators.username).toHaveText(
                    signedInStudent.name,
                );
            });
        },
    );

    test(
        "[E2E-0402] Session survives opening new tab",
        { tag: ["@e2e", "@session"] },
        async ({ signedInStudent, dashboardPage, openNewTab }) => {
            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(dashboardPage.header.locators.username).toHaveText(
                    signedInStudent.name,
                );
            });

            await test.step("Open the dashboard in a new tab", async () => {
                const newTab = await openNewTab();
                await newTab.dashboardPage.open();

                await expect(newTab.page).toHaveURL("/dashboard");
                await expect(
                    newTab.dashboardPage.header.locators.username,
                ).toHaveText(signedInStudent.name);
            });
        },
    );
});
