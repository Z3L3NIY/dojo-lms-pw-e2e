import { messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Rejected sign-in", () => {
    test(
        "[API-0202] Sign-in with unregistered email gives the same error as a wrong password",
        { tag: ["@api", "@sign-in"] },
        async ({ guestApi, unregisteredStudent }) => {
            const { email, password } = unregisteredStudent;

            await test.step("Sign in with an unregistered email", async () => {
                const response = await guestApi.users.signInRequest({
                    email,
                    password,
                });

                expect(response.status()).toBe(401);
                expect(await response.json()).toEqual({
                    error: messages.invalidCredentials,
                });
            });
        },
    );

    test(
        "[API-0203] Sign-in is blocked after 20 attempts with the same email",
        { tag: ["@api", "@sign-in"] },
        async ({ guestApi, unregisteredStudent }) => {
            const { email, password } = unregisteredStudent;

            await test.step("Fail to sign in 20 times", async () => {
                for (let attempt = 1; attempt <= 20; attempt++) {
                    const response = await guestApi.users.signInRequest({
                        email,
                        password,
                    });
                    expect(response.status(), `attempt ${attempt}`).toBe(401);
                }
            });

            await test.step("Sign in once more", async () => {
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
});
