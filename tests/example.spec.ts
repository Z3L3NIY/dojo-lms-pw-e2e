import { test, expect } from "@playwright/test";

test("has title", async ({ page }) => {
    await page.goto("/courses");

    await expect(page).toHaveTitle(/Dojo LMS Lite/);
});
