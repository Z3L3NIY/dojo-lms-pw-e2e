// plan: specs/sign-up.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";
import {
    clientValidationCases,
    overLimitCases,
    serverErrorCases,
} from "./sign-up.data";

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
                    const apiRequests: string[] = [];
                    page.on("request", (request) => {
                        const { pathname } = new URL(request.url());
                        if (pathname.startsWith("/api/")) {
                            apiRequests.push(`${request.method()} ${pathname}`);
                        }
                    });

                    await test.step("Submit the form with an invalid field", async () => {
                        await signUpPage.open();
                        await signUpPage.attemptSignUp({
                            ...unregisteredStudent,
                            ...overrides,
                        });
                    });

                    await test.step("The browser blocks the form at the invalid field and sends nothing", async () => {
                        const input =
                            signUpPage.locators[`${invalidField}Input`];

                        await expect(input).toBeFocused();
                        await expect(input).toHaveJSProperty(
                            "validity.valid",
                            false,
                        );
                        await expect(page).toHaveURL("/sign-up");
                        expect(apiRequests).toEqual([]);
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
                        reason: "Invalid data is rejected with 400",
                    },
                ],
                { scope: "test" },
            ],
        });

        for (const { testId, title, overrides, error } of serverErrorCases) {
            test(
                `[${testId}] ${title}`,
                { tag: ["@e2e", "@sign-up"] },
                async ({ page, signUpPage, unregisteredStudent }) => {
                    const student = { ...unregisteredStudent, ...overrides };

                    await test.step("Submit the form with the invalid value", async () => {
                        await signUpPage.open();
                        await signUpPage.attemptSignUp(student);
                    });

                    await test.step("The server's error is shown and the form keeps its values", async () => {
                        await expect(
                            signUpPage.locators.errorMessage,
                        ).toHaveText(error);
                        await expect(page).toHaveURL("/sign-up");
                        await expect(signUpPage.locators.nameInput).toHaveValue(
                            student.name,
                        );
                        await expect(
                            signUpPage.locators.emailInput,
                        ).toHaveValue(student.email);
                        await expect(
                            signUpPage.locators.signUpButton,
                        ).toBeEnabled();
                    });

                    await test.step("The user is still a guest after a reload", async () => {
                        await page.reload();

                        await expect(
                            signUpPage.header.locators.signInLink,
                        ).toBeVisible();
                    });
                },
            );
        }

        for (const { testId, title, overrides, error } of overLimitCases) {
            // Known issue B2: the form cuts long input without a message and signs up
            test.fail(
                `[${testId}] ${title}`,
                { tag: ["@e2e", "@sign-up"] },
                async ({ page, signUpPage, unregisteredStudent, cleanup }) => {
                    await test.step("Submit the form with a value over the limit", async () => {
                        await signUpPage.open();
                        const userId = await signUpPage.signUpIfAccepted({
                            ...unregisteredStudent,
                            ...overrides,
                        });
                        // eslint-disable-next-line playwright/no-conditional-in-test -- cleanup only, the checks always run
                        if (userId) cleanup.addUser(userId);
                    });

                    await test.step("The error is shown and the user stays on the page", async () => {
                        await expect(
                            signUpPage.locators.errorMessage,
                        ).toHaveText(error);
                        await expect(page).toHaveURL("/sign-up");
                    });

                    await test.step("The user is still a guest after a reload", async () => {
                        await page.reload();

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
            async ({ page, registeredStudent, signUpPage, guestApi }) => {
                await test.step("Sign up with a registered email", async () => {
                    await signUpPage.open();
                    await signUpPage.attemptSignUp({
                        name: "Another student",
                        email: registeredStudent.email,
                        password: "Another1234!",
                    });
                });

                await test.step("The error appears", async () => {
                    await expect(signUpPage.locators.errorMessage).toHaveText(
                        messages.emailTaken,
                    );
                });

                await test.step("The user is still a guest after a reload", async () => {
                    await page.reload();

                    await expect(page).toHaveURL("/sign-up");
                    await expect(
                        signUpPage.header.locators.signInLink,
                    ).toBeVisible();
                });

                await test.step("The existing account keeps its password", async () => {
                    const response = await guestApi.users.signInRequest({
                        email: registeredStudent.email,
                        password: registeredStudent.password,
                    });

                    expect(response.status()).toBe(200);
                });
            },
        );
    });
});
