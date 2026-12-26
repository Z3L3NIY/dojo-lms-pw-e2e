// plan: specs/sign-out.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";
import { cookieAttributes, setCookieHeaders } from "@utils";

// A student's session gets 403 for this request, an ended one 401. It changes nothing.
const unknownUserId = "unknown-user";

test.describe("Signing out (API)", () => {
    test(
        "[API-0303] Sign-out ends the session on the server and removes the cookie",
        { tag: ["@api", "@sign-out"] },
        async ({ studentApi, openApiAs, registeredStudent }) => {
            const sessionCopy =
                await test.step("Open a second context with the student's session", async () =>
                    openApiAs(registeredStudent));

            await test.step("Check the session with the second context", async () => {
                const response =
                    await sessionCopy.users.deleteUserRequest(unknownUserId);
                expect(response.status()).toBe(403);
                expect(await response.json()).toEqual({
                    error: messages.adminRightsRequired,
                });
            });

            await test.step("Sign out with the first context", async () => {
                const response = await studentApi.users.signOutRequest();
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });

                const cookies = setCookieHeaders(response);
                expect(cookies).toEqual([
                    expect.stringMatching(/^dojo_session=;/),
                ]);
                const { expires } = cookieAttributes(cookies.join());
                expect(Date.parse(String(expires))).toBeLessThan(Date.now());
            });

            await test.step("Check the old session with the second context, which still sends the cookie", async () => {
                const response =
                    await sessionCopy.users.deleteUserRequest(unknownUserId);
                expect(response.status()).toBe(401);
                expect(await response.json()).toEqual({
                    error: messages.signInRequired,
                });
            });
        },
    );

    test(
        "[API-0304] Signing out of one session keeps the user's other session",
        { tag: ["@api", "@sign-out"] },
        async ({ studentApi, guestApi, registeredStudent }) => {
            await test.step("Sign the student in with another context", async () => {
                await guestApi.users.signIn({
                    email: registeredStudent.email,
                    password: registeredStudent.password,
                });
            });

            await test.step("Check both sessions", async () => {
                const signUpSession =
                    await studentApi.users.deleteUserRequest(unknownUserId);
                expect(signUpSession.status()).toBe(403);
                expect(await signUpSession.json()).toEqual({
                    error: messages.adminRightsRequired,
                });

                const signInSession =
                    await guestApi.users.deleteUserRequest(unknownUserId);
                expect(signInSession.status()).toBe(403);
                expect(await signInSession.json()).toEqual({
                    error: messages.adminRightsRequired,
                });
            });

            await test.step("Sign out with the session from the sign-up", async () => {
                const response = await studentApi.users.signOutRequest();
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Check the session from the sign-in", async () => {
                const response =
                    await guestApi.users.deleteUserRequest(unknownUserId);
                expect(response.status()).toBe(403);
                expect(await response.json()).toEqual({
                    error: messages.adminRightsRequired,
                });
            });
        },
    );

    test(
        "[API-0305] Sign-out without a session succeeds",
        { tag: ["@api", "@sign-out"] },
        async ({ guestApi }) => {
            await test.step("Send the sign-out request as a guest", async () => {
                const response = await guestApi.users.signOutRequest();
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });
        },
    );
});
