import { messages } from "@data";
import { expect, test } from "@fixtures";
import { clientValidationCases } from "./sign-up.data";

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
