// plan: specs/sign-in.plan.md
// API-0229…0232 are from a second plan: specs/accounts-gaps.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";
import { collectStatuses } from "@utils";
import { serverValidationCases, uncountedCases } from "./sign-in.data";

test.describe("Rejected sign-in", () => {
    test(
        "[API-0202] Sign-in with unregistered email gives the same error as a wrong password",
        { tag: ["@api", "@sign-in"] },
        async ({ guestApi, registeredStudent }) => {
            const { email, password } = registeredStudent;
            const attempts = {
                "an unregistered email": { email: `new-${email}`, password },
                "a wrong password": { email, password: "Wrong1234!" },
            };

            for (const [name, credentials] of Object.entries(attempts)) {
                await test.step(`Sign in with ${name}`, async () => {
                    const response =
                        await guestApi.users.signInRequest(credentials);

                    expect(response.status()).toBe(401);
                    expect(await response.json()).toEqual({
                        error: messages.invalidCredentials,
                    });
                });
            }
        },
    );

    test(
        "[API-0203] Sign-in is blocked after 20 requests with the same email, even with the correct password",
        { tag: ["@api", "@sign-in"] },
        async ({ guestApi, registeredStudent }) => {
            const { email, password } = registeredStudent;

            await test.step("Fail to sign in until the limit is used up", async () => {
                // 19, not 20: the student's sign-up was the first request with this email
                const statuses = await collectStatuses(19, () =>
                    guestApi.users.signInRequest({
                        email,
                        password: "Wrong1234!",
                    }),
                );
                expect(statuses).toEqual(Array(19).fill(401));
            });

            await test.step("Sign in with the correct password", async () => {
                const response = await guestApi.users.signInRequest({
                    email,
                    password,
                });

                expect(response.status()).toBe(429);
                expect(await response.json()).toEqual({
                    error: messages.tooManyAttempts,
                });
            });
        },
    );

    test(
        "[API-0215] The request limit ignores the letter case of the email",
        { tag: ["@api", "@sign-in"] },
        async ({ guestApi, unregisteredStudent }) => {
            const { email } = unregisteredStudent;

            await test.step("Send 20 requests with the password `Wrong1234!`, writing the e-mail in lower case and in upper case by turns", async () => {
                const spellings = [email.toLowerCase(), email.toUpperCase()];

                const statuses = await collectStatuses(20, (index) =>
                    guestApi.users.signInRequest({
                        email: spellings[index % spellings.length],
                        password: "Wrong1234!",
                    }),
                );
                expect(statuses).toEqual(Array(20).fill(401));
            });

            await test.step("Send one more with the first letter of the e-mail in upper case and the rest in lower case", async () => {
                const response = await guestApi.users.signInRequest({
                    email:
                        email.charAt(0).toUpperCase() +
                        email.slice(1).toLowerCase(),
                    password: "Wrong1234!",
                });

                expect(response.status()).toBe(429);
                expect(await response.json()).toEqual({
                    error: messages.tooManyAttempts,
                });
            });
        },
    );

    for (const { testId, title, overrides, error } of serverValidationCases) {
        test(
            `[${testId}] ${title}`,
            { tag: ["@api", "@sign-in"] },
            async ({ guestApi, unregisteredStudent }) => {
                const { email, password } = unregisteredStudent;

                await test.step("Sign in with invalid data", async () => {
                    const response = await guestApi.users.signInRequest({
                        email,
                        password,
                        ...overrides,
                    });

                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error });
                });
            },
        );
    }

    test(
        "[API-0227] Requests with invalid data don't count towards the limit",
        { tag: ["@api", "@sign-in"] },
        async ({ guestApi, unregisteredStudent }) => {
            const { email } = unregisteredStudent;

            await test.step("Send 20 requests with this e-mail and the password `1234567`", async () => {
                const statuses = await collectStatuses(20, () =>
                    guestApi.users.signInRequest({
                        email,
                        password: "1234567",
                    }),
                );
                expect(statuses).toEqual(Array(20).fill(400));
            });

            await test.step("Sign in with this e-mail and the password `Wrong1234!`", async () => {
                const response = await guestApi.users.signInRequest({
                    email,
                    password: "Wrong1234!",
                });

                expect(response.status()).toBe(401);
                expect(await response.json()).toEqual({
                    error: messages.invalidCredentials,
                });
            });
        },
    );

    test(
        "[API-0229] A successful sign-in counts towards the limit and doesn't reset it",
        { tag: ["@api", "@sign-in"] },
        async ({ guestApi, registeredStudent }) => {
            const { email, password } = registeredStudent;
            // The student's sign-up was the first request with this email
            const failNineTimes = async () => {
                const statuses = await collectStatuses(9, () =>
                    guestApi.users.signInRequest({
                        email,
                        password: "Wrong1234!",
                    }),
                );
                expect(statuses).toEqual(Array(9).fill(401));
            };

            await test.step(
                "Sign in 9 times with the password `Wrong1234!`",
                failNineTimes,
            );

            await test.step("Sign in with the correct password", async () => {
                const response = await guestApi.users.signInRequest({
                    email,
                    password,
                });

                expect(response.status()).toBe(200);
            });

            await test.step(
                "Sign in 9 times with the password `Wrong1234!` again",
                failNineTimes,
            );

            await test.step("Sign in with the correct password again", async () => {
                const response = await guestApi.users.signInRequest({
                    email,
                    password,
                });

                expect(response.status()).toBe(429);
                expect(await response.json()).toEqual({
                    error: messages.tooManyAttempts,
                });
            });
        },
    );

    for (const row of uncountedCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@sign-in"] },
            async ({ guestApi, unregisteredStudent }) => {
                const credentials = {
                    email: unregisteredStudent.email,
                    password: "Wrong1234!",
                };

                await test.step("Send 20 sign-in requests with this e-mail and the password `Wrong1234!`, changed as the table says", async () => {
                    const errors: unknown[] = [];
                    const statuses = await collectStatuses(20, async () => {
                        const response = await guestApi.users.signInRequest(
                            { ...credentials, ...row.body },
                            row.options,
                        );
                        errors.push(await response.json());
                        return response;
                    });

                    expect(statuses).toEqual(Array(20).fill(row.status));
                    expect(errors).toEqual(
                        Array(20).fill({ error: row.error }),
                    );
                });

                await test.step("Send the same request unchanged", async () => {
                    const response =
                        await guestApi.users.signInRequest(credentials);

                    expect(response.status()).toBe(401);
                    expect(await response.json()).toEqual({
                        error: messages.invalidCredentials,
                    });
                });
            },
        );
    }
});
