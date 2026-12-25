// plan: specs/sign-up.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";
import { collectStatuses } from "@utils";
import { serverValidationCases } from "./sign-up.data";

test.describe("Rejected sign-up", () => {
    test(
        "[API-0117] Registered email in another letter case is rejected",
        { tag: ["@api", "@sign-up"] },
        async ({ guestApi, registeredStudent }) => {
            await test.step("Sign up with the student's e-mail written in upper case and another password", async () => {
                const response = await guestApi.users.signUpRequest({
                    name: "Another student",
                    email: registeredStudent.email.toUpperCase(),
                    password: "Another1234!",
                });

                expect(response.status()).toBe(409);
                expect(await response.json()).toEqual({
                    error: messages.emailTaken,
                });
            });
        },
    );

    for (const { testId, title, overrides, error } of serverValidationCases) {
        test(
            `[${testId}] ${title}`,
            { tag: ["@api", "@sign-up"] },
            async ({ guestApi, unregisteredStudent }) => {
                await test.step("Sign up with invalid data", async () => {
                    const response = await guestApi.users.signUpRequest({
                        ...unregisteredStudent,
                        ...overrides,
                    });

                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error });
                });
            },
        );
    }

    test(
        "[API-0129] Sign-up is blocked after 20 sign-in requests with the same email",
        { tag: ["@api", "@sign-up"] },
        async ({ guestApi, unregisteredStudent, cleanup }) => {
            const { email } = unregisteredStudent;

            await test.step("Send 20 sign-in requests with this e-mail, one after another", async () => {
                const statuses = await collectStatuses(20, () =>
                    guestApi.users.signInRequest({
                        email,
                        password: "Wrong1234!",
                    }),
                );
                expect(statuses).toEqual(Array(20).fill(401));
            });

            await test.step("Sign up with this e-mail and otherwise valid data", async () => {
                const response =
                    await guestApi.users.signUpRequest(unregisteredStudent);
                // Not blocked: the user exists and has to be deleted
                await cleanup.addUserFrom(response);

                expect(response.status()).toBe(429);
                expect(await response.json()).toEqual({
                    error: messages.tooManyAttempts,
                });
            });
        },
    );
});
