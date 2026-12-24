import { messages } from "@data";
import { expect, test } from "@fixtures";
import { clientValidationCases } from "./sign-in.data";

test.describe("Rejected sign-in", () => {
    test.describe("Wrong credentials", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 401",
                        url: "/api/auth/sign-in",
                        reason: "Wrong credentials are rejected with 401",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-0206] Sign-in with wrong password is rejected",
            { tag: ["@e2e", "@sign-in"] },
            async ({ page, signInPage, registeredStudent }) => {
                await test.step("Sign in with a wrong password", async () => {
                    await signInPage.open();
                    await signInPage.signIn({
                        email: registeredStudent.email,
                        password: "Wrong1234!",
                    });
                });

                await test.step("The error appears", async () => {
                    await expect(signInPage.locators.errorMessage).toHaveText(
                        messages.invalidCredentials,
                    );
                });

                await test.step("The user is still a guest after a reload", async () => {
                    await page.reload();

                    await expect(page).toHaveURL("/sign-in");
                    await expect(
                        signInPage.header.locators.signInLink,
                    ).toBeVisible();
                });
            },
        );
    });

    test.describe("Browser validation", () => {
        for (const {
            testId,
            title,
            overrides,
            invalidField,
        } of clientValidationCases) {
            test(
                `[${testId}] ${title}`,
                { tag: ["@e2e", "@sign-in"] },
                async ({ page, signInPage, unregisteredStudent }) => {
                    const apiRequests: string[] = [];
                    page.on("request", (request) => {
                        const { pathname } = new URL(request.url());
                        if (pathname.startsWith("/api/")) {
                            apiRequests.push(`${request.method()} ${pathname}`);
                        }
                    });

                    await test.step("Submit the form with an invalid field", async () => {
                        await signInPage.open();
                        await signInPage.signIn({
                            ...unregisteredStudent,
                            ...overrides,
                        });
                    });

                    await test.step("The browser blocks the form at the invalid field and sends nothing", async () => {
                        const input =
                            signInPage.locators[`${invalidField}Input`];

                        await expect(input).toBeFocused();
                        await expect(input).toHaveJSProperty(
                            "validity.valid",
                            false,
                        );
                        await expect(page).toHaveURL("/sign-in");
                        expect(apiRequests).toEqual([]);
                    });
                },
            );
        }
    });
});
