// plan: specs/sign-up.plan.md
import { expect, test } from "@fixtures";

test.describe("Sign Up page for a signed-in user", () => {
    test(
        "[E2E-0105] Signed-in user is redirected from Sign Up to Dashboard",
        { tag: ["@e2e", "@sign-up"] },
        async ({ page, signedInStudent, signUpPage, dashboardPage }) => {
            await test.step("Open the Sign Up page", async () => {
                await signUpPage.open();

                await expect(page).toHaveURL("/dashboard");
                await expect(dashboardPage.header.locators.username).toHaveText(
                    signedInStudent.name,
                );
            });
        },
    );
});
