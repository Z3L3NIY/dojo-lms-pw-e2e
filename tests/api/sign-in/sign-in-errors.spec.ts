import { messages } from "@data";
import { expect, test } from "@fixtures";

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
                // Starts at 2: the student's sign-up was the first request with this email
                for (let count = 2; count <= 20; count++) {
                    const response = await guestApi.users.signInRequest({
                        email,
                        password: "Wrong1234!",
                    });
                    expect(response.status(), `request ${count}`).toBe(401);
                }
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
});
