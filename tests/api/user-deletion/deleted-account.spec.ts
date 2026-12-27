// plan: specs/accounts-gaps.plan.md
import { demoCourse, messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Sessions and account of a deleted user", () => {
    test(
        "[API-1701] Deleting a user ends all of their sessions at once",
        { tag: ["@api", "@user-deletion"] },
        async ({ adminApi, studentApi, guestApi, registeredStudent }) => {
            const { id, email, password } = registeredStudent;
            const sessions = {
                "the session from the sign-up": studentApi,
                "the second session": guestApi,
            };

            await test.step("Sign in a second time, in another context", async () => {
                await guestApi.users.signIn({ email, password });
            });

            for (const [name, api] of Object.entries(sessions)) {
                await test.step(`Enrol in the demo course with ${name}`, async () => {
                    const response = await api.enrolments.enrolRequest(
                        demoCourse.id,
                    );

                    expect(response.status()).toBe(200);
                });
            }

            await test.step("Delete the student as the admin", async () => {
                const response = await adminApi.users.deleteUserRequest(id);

                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            for (const [name, api] of Object.entries(sessions)) {
                await test.step(`Send the same enrolment request with ${name}`, async () => {
                    const response = await api.enrolments.enrolRequest(
                        demoCourse.id,
                    );

                    expect(response.status()).toBe(401);
                    expect(await response.json()).toEqual({
                        error: messages.signInRequired,
                    });
                });
            }
        },
    );

    test(
        "[API-1702] A deleted user can't sign in, and deleting them again answers 404",
        { tag: ["@api", "@user-deletion"] },
        async ({ adminApi, guestApi, openApiAs, registeredStudent }) => {
            const { id, email, password } = registeredStudent;

            await test.step("Sign in with the student's e-mail and password as a guest", async () => {
                const response = await guestApi.users.signInRequest({
                    email,
                    password,
                });

                expect(response.status()).toBe(200);
            });

            await test.step("Delete the student as the admin", async () => {
                const response = await adminApi.users.deleteUserRequest(id);

                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Sign in with the same e-mail and password as another guest", async () => {
                const anotherGuest = await openApiAs();
                const response = await anotherGuest.users.signInRequest({
                    email,
                    password,
                });

                expect(response.status()).toBe(401);
                expect(await response.json()).toEqual({
                    error: messages.invalidCredentials,
                });
            });

            await test.step("Delete the same user ID again", async () => {
                const response = await adminApi.users.deleteUserRequest(id);

                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.accountNotFound,
                });
            });
        },
    );
});
