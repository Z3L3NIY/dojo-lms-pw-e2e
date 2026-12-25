// plan: specs/sign-in.plan.md
import type { User } from "@api";
import { expect, test } from "@fixtures";

test.describe("Successful sign-in", () => {
    test(
        "[API-0201] User can sign in with uppercase email",
        { tag: ["@api", "@sign-in"] },
        async ({ guestApi, registeredStudent }) => {
            await test.step("Sign in with the email in upper case", async () => {
                const response = await guestApi.users.signInRequest({
                    email: registeredStudent.email.toUpperCase(),
                    password: registeredStudent.password,
                });

                expect(response.status()).toBe(200);
                const { user } = (await response.json()) as { user: User };
                expect(user.id).toBe(registeredStudent.id);
            });
        },
    );
});
