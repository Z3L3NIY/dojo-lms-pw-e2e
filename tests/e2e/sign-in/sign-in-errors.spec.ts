// plan: specs/sign-in.plan.md
import { createStudentCredentials, messages } from "@data";
import { expect, test } from "@fixtures";
import {
    clientValidationCases,
    longestPassword,
    overLimitCases,
} from "./sign-in.data";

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

    test.describe("Request limit", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 429",
                        url: "/api/auth/sign-in",
                        reason: "Attempts over the limit are rejected with 429",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-0214] Too many attempts are reported in the form",
            { tag: ["@e2e", "@sign-in"] },
            async ({ page, signInPage, unregisteredStudent, guestApi }) => {
                const credentials = {
                    email: unregisteredStudent.email,
                    password: "Wrong1234!",
                };

                await test.step("Use up the limit of the e-mail through the API", async () => {
                    for (let count = 1; count <= 20; count++) {
                        const response =
                            await guestApi.users.signInRequest(credentials);
                        expect(response.status(), `request ${count}`).toBe(401);
                    }
                });

                await test.step("Open `/sign-in`, enter this e-mail and the password `Wrong1234!`, and click `Увійти` in the form", async () => {
                    await signInPage.open();
                    await signInPage.signIn(credentials);

                    await expect(signInPage.locators.errorMessage).toHaveText(
                        messages.tooManyAttempts,
                    );
                    await expect(page).toHaveURL("/sign-in");
                    await expect(signInPage.locators.emailInput).toHaveValue(
                        credentials.email,
                    );
                    await expect(signInPage.locators.passwordInput).toHaveValue(
                        credentials.password,
                    );
                    await expect(
                        signInPage.locators.signInButton,
                    ).toBeEnabled();
                });

                await test.step("Reload the page", async () => {
                    await page.reload();

                    await expect(
                        signInPage.header.locators.signInLink,
                    ).toBeVisible();
                });
            },
        );
    });

    test.describe("Input over the limit", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 400",
                        url: "/api/auth/sign-in",
                        reason: "Invalid data is rejected with 400",
                    },
                    {
                        message: "status of 401",
                        url: "/api/auth/sign-in",
                        reason: "Known issue B2: the cut e-mail is rejected with 401",
                    },
                ],
                { scope: "test" },
            ],
        });

        for (const { testId, title, overrides, error } of overLimitCases) {
            // Known issue B2: the form cuts long input without a message and sends the cut value
            test.fail(
                `[${testId}] ${title}`,
                { tag: ["@e2e", "@sign-in"] },
                async ({ page, signInPage, guestApi, cleanup }) => {
                    const student = createStudentCredentials({
                        password: longestPassword,
                    });

                    await test.step("Create a student with the password of 128 characters", async () => {
                        const { id } = await guestApi.users.signUp(student);
                        cleanup.addUser(id);
                    });

                    await test.step("Open `/sign-in`, enter the e-mail and the password from the table and click `Увійти` in the form", async () => {
                        await signInPage.open();
                        await signInPage.signIn({ ...student, ...overrides });

                        await expect(
                            signInPage.locators.errorMessage,
                        ).toHaveText(error);
                        await expect(page).toHaveURL("/sign-in");
                    });

                    await test.step("Reload the page", async () => {
                        await page.reload();

                        await expect(
                            signInPage.header.locators.signInLink,
                        ).toBeVisible();
                    });
                },
            );
        }
    });
});
