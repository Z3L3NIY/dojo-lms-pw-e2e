// plan: specs/interface.plan.md
import { expect, test } from "@fixtures";

// Only the keyboard is used: no clicks and no `fill`
test.describe("Signing in with the keyboard", () => {
    test(
        "[E2E-1932] Student signs in with the keyboard only",
        { tag: ["@e2e", "@interface"] },
        async ({ registeredStudent, signInPage, dashboardPage, page }) => {
            const { emailInput, passwordInput, signInButton } =
                signInPage.locators;

            await test.step("Open `/sign-in`, press Tab until `Email` has the focus, and type the e-mail", async () => {
                await signInPage.open();
                await signInPage.pressTabUntil(emailInput);
                await signInPage.typeText(registeredStudent.email);
                await expect(emailInput).toHaveValue(registeredStudent.email);
            });

            await test.step("Press Tab", async () => {
                await signInPage.pressKey("Tab");
                await expect(passwordInput).toBeFocused();
            });

            await test.step("Type the password and press Tab", async () => {
                await signInPage.typeText(registeredStudent.password);
                await signInPage.pressKey("Tab");
                await expect(signInButton).toBeFocused();
            });

            await test.step("Press Enter", async () => {
                await signInPage.pressKey("Enter");
                await expect(page).toHaveURL("/dashboard");
                await expect(dashboardPage.locators.heading).toBeVisible();
            });
        },
    );

    test(
        "[E2E-1933] The skip link moves the keyboard past the header",
        { tag: ["@e2e", "@interface"] },
        async ({ signInPage, page }) => {
            const { skipLink, emailInput } = signInPage.locators;

            await test.step("Open `/sign-in`", async () => {
                await signInPage.open();
                await expect(skipLink).not.toBeInViewport();
            });

            await test.step("Press Tab", async () => {
                await signInPage.pressKey("Tab");
                await expect(skipLink).toBeFocused();
                await expect(skipLink).toBeInViewport();
            });

            await test.step("Press Enter", async () => {
                await signInPage.pressKey("Enter");
                await expect(page).toHaveURL("/sign-in#main");
            });

            await test.step("Press Tab", async () => {
                await signInPage.pressKey("Tab");
                await expect(emailInput).toBeFocused();
            });
        },
    );
});
