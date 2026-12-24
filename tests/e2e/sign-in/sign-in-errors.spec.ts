import { messages } from "@data";
import { expect, test } from "@fixtures";
import { clientValidationCases, serverValidationCases } from "./sign-in.data";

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

                await test.step("The error appears and the user stays a guest", async () => {
                    await expect(signInPage.locators.errorMessage).toHaveText(
                        messages.invalidCredentials,
                    );
                    await expect(page).toHaveURL("/sign-in");
                    await expect(
                        signInPage.header.locators.signInLink,
                    ).toBeVisible();
                });
            },
        );

        test(
            "[E2E-0207] Sign-in with unregistered email is rejected",
            { tag: ["@e2e", "@sign-in"] },
            async ({ page, signInPage, unregisteredStudent }) => {
                await test.step("Sign in with an unregistered email", async () => {
                    await signInPage.open();
                    await signInPage.signIn(unregisteredStudent);
                });

                await test.step("The error appears and the user stays a guest", async () => {
                    await expect(signInPage.locators.errorMessage).toHaveText(
                        messages.invalidCredentials,
                    );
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
                    await test.step("Submit the form with an invalid field", async () => {
                        await signInPage.open();
                        await signInPage.signIn({
                            ...unregisteredStudent,
                            ...overrides,
                        });
                    });

                    await test.step("The browser blocks the form at the invalid field", async () => {
                        const input =
                            signInPage.locators[`${invalidField}Input`];

                        await expect(input).toBeFocused();
                        await expect(input).toHaveJSProperty(
                            "validity.valid",
                            false,
                        );
                        await expect(page).toHaveURL("/sign-in");
                    });
                },
            );
        }
    });

    test.describe("Server validation", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 400",
                        url: "/api/auth/sign-in",
                        reason: "Invalid input is rejected with 400",
                    },
                ],
                { scope: "test" },
            ],
        });

        for (const {
            testId,
            title,
            overrides,
            error,
        } of serverValidationCases) {
            test(
                `[${testId}] ${title}`,
                { tag: ["@e2e", "@sign-in"] },
                async ({ page, signInPage, unregisteredStudent }) => {
                    await test.step("Submit the form with invalid data", async () => {
                        await signInPage.open();
                        await signInPage.signIn({
                            ...unregisteredStudent,
                            ...overrides,
                        });
                    });

                    await test.step("The error appears and the user stays a guest", async () => {
                        await expect(
                            signInPage.locators.errorMessage,
                        ).toHaveText(error);
                        await expect(page).toHaveURL("/sign-in");
                        await expect(
                            signInPage.header.locators.signInLink,
                        ).toBeVisible();
                    });
                },
            );
        }
    });

    test.describe("Too many attempts", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 429",
                        url: "/api/auth/sign-in",
                        reason: "Too many attempts are rejected with 429",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-0215] Sign-in is blocked after 20 attempts with the same email",
            { tag: ["@e2e", "@sign-in"] },
            async ({ page, signInPage, guestApi, unregisteredStudent }) => {
                const { email, password } = unregisteredStudent;

                await test.step("Fail to sign in 20 times through the API", async () => {
                    for (let attempt = 1; attempt <= 20; attempt++) {
                        const response = await guestApi.users.signInRequest({
                            email,
                            password,
                        });
                        expect(response.status(), `attempt ${attempt}`).toBe(
                            401,
                        );
                    }
                });

                await test.step("Sign in once more through the form", async () => {
                    await signInPage.open();
                    await signInPage.signIn({ email, password });
                });

                await test.step("The error about too many attempts appears", async () => {
                    await expect(signInPage.locators.errorMessage).toHaveText(
                        messages.tooManyAttempts,
                    );
                    await expect(page).toHaveURL("/sign-in");
                });
            },
        );
    });
});
