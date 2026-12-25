// plan: specs/sign-in.plan.md
import { expect, test } from "@fixtures";

test.describe("Sign In page for a signed-in user", () => {
    test(
        "[E2E-0208] Signed-in user is redirected from Sign In to Dashboard",
        { tag: ["@e2e", "@sign-in"] },
        async ({ page, signedInStudent, signInPage, dashboardPage }) => {
            await test.step("Open the Sign In page", async () => {
                await signInPage.open();

                await expect(page).toHaveURL("/dashboard");
                await expect(dashboardPage.header.locators.username).toHaveText(
                    signedInStudent.name,
                );
            });
        },
    );
});
