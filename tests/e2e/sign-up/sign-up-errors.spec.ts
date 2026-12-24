import { messages } from "@data";
import { expect, test } from "@fixtures";
import { clientValidationCases, serverValidationCases } from "./sign-up.data";

test.describe("Rejected sign-up", () => {
    test.describe("Browser validation", () => {
        for (const {
            testId,
            title,
            overrides,
            invalidField,
        } of clientValidationCases) {
            test(
                `[${testId}] ${title}`,
                { tag: ["@e2e", "@sign-up"] },
                async ({ page, signUpPage, unregisteredStudent }) => {
                    await test.step("Submit the form with an invalid field", async () => {
                        await signUpPage.open();
                        await signUpPage.attemptSignUp({
                            ...unregisteredStudent,
                            ...overrides,
                        });
                    });

                    await test.step("The browser blocks the form at the invalid field", async () => {
                        const input =
                            signUpPage.locators[`${invalidField}Input`];

                        await expect(input).toBeFocused();
                        await expect(input).toHaveJSProperty(
                            "validity.valid",
                            false,
                        );
                        await expect(page).toHaveURL("/sign-up");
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
                        url: "/api/auth/sign-up",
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
                { tag: ["@e2e", "@sign-up"] },
                async ({ page, signUpPage, unregisteredStudent }) => {
                    await test.step("Submit the form with invalid data", async () => {
                        await signUpPage.open();
                        await signUpPage.attemptSignUp({
                            ...unregisteredStudent,
                            ...overrides,
                        });
                    });

                    await test.step("The error appears and the user stays a guest", async () => {
                        await expect(
                            signUpPage.locators.errorMessage,
                        ).toHaveText(error);
                        await expect(page).toHaveURL("/sign-up");
                        await expect(
                            signUpPage.header.locators.signInLink,
                        ).toBeVisible();
                    });
                },
            );
        }
    });

    test.describe("Duplicate email", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 409",
                        url: "/api/auth/sign-up",
                        reason: "A registered email is rejected with 409",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-0114] User with duplicate email can not be signed up",
            { tag: ["@e2e", "@sign-up"] },
            async ({ page, registeredStudent, signUpPage }) => {
                await test.step("Sign up with a registered email", async () => {
                    await signUpPage.open();
                    await signUpPage.attemptSignUp({
                        name: "Another student",
                        email: registeredStudent.email,
                        password: "Another1234!",
                    });
                });

                await test.step("The error appears and the user stays a guest", async () => {
                    await expect(signUpPage.locators.errorMessage).toHaveText(
                        messages.emailTaken,
                    );
                    await expect(page).toHaveURL("/sign-up");
                    await expect(
                        signUpPage.header.locators.signInLink,
                    ).toBeVisible();
                });
            },
        );
    });
});
