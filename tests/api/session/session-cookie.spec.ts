// plan: specs/session.plan.md
import type { APIResponse } from "@playwright/test";
import type { User } from "@api";
import { demoCourse, messages } from "@data";
import { expect, test } from "@fixtures";

/** The values of the response's `Set-Cookie` headers, as the server sent them. */
function setCookieHeaders(response: APIResponse): string[] {
    return response
        .headersArray()
        .filter(({ name }) => name.toLowerCase() === "set-cookie")
        .map(({ value }) => value);
}

/** The attributes of a `Set-Cookie` header by lower-case name. A flag's value is empty. */
function cookieAttributes(header: string): Record<string, string> {
    return Object.fromEntries(
        header
            .split(";")
            .slice(1)
            .map((attribute) => {
                const [name = "", value = ""] = attribute.trim().split("=");
                return [name.toLowerCase(), value];
            }),
    );
}

/** The documented attributes of a new session cookie. `Secure` depends on the app's URL. */
function checkSessionCookieAttributes(response: APIResponse): void {
    const attributes = cookieAttributes(setCookieHeaders(response).join());
    const secondsUntilExpiry =
        (Date.parse(String(attributes["expires"])) -
            Date.parse(String(response.headers()["date"]))) /
        1000;

    expect(attributes).toHaveProperty("max-age", "604800");
    expect(Math.abs(secondsUntilExpiry - 604800)).toBeLessThanOrEqual(5);
    expect(attributes).toHaveProperty("path", "/");
    expect(attributes).toHaveProperty("httponly", "");
    expect(attributes).toHaveProperty("samesite", "lax");
    expect(attributes).not.toHaveProperty("domain");
}

/** Registers the created user for cleanup, if the response has one. Call it before any check. */
async function registerForCleanup(
    response: APIResponse,
    cleanup: { addUser: (userId: string) => void },
): Promise<void> {
    const { user } = (await response.json()) as { user?: User };
    if (user) cleanup.addUser(user.id);
}

test.describe("Session cookie", () => {
    test(
        "[API-0402] Sign-in sets a 7-day session cookie that is HttpOnly and SameSite=Lax",
        { tag: ["@api", "@session"] },
        async ({ guestApi, registeredStudent }) => {
            const response =
                await test.step("Sign in with the student's e-mail and password as a guest", async () => {
                    const signInResponse = await guestApi.users.signInRequest({
                        email: registeredStudent.email,
                        password: registeredStudent.password,
                    });

                    expect(signInResponse.status()).toBe(200);
                    expect(setCookieHeaders(signInResponse)).toEqual([
                        expect.stringMatching(/^dojo_session=[^;]+/),
                    ]);
                    return signInResponse;
                });

            await test.step("Check the attributes of the cookie", async () => {
                checkSessionCookieAttributes(response);
            });
        },
    );

    test(
        "[API-0403] Sign-up sets a 7-day session cookie that is HttpOnly and SameSite=Lax",
        { tag: ["@api", "@session"] },
        async ({ guestApi, unregisteredStudent, cleanup }) => {
            const response = await test.step("Sign up as a guest", async () => {
                const signUpResponse =
                    await guestApi.users.signUpRequest(unregisteredStudent);
                await registerForCleanup(signUpResponse, cleanup);

                expect(signUpResponse.status()).toBe(201);
                expect(setCookieHeaders(signUpResponse)).toEqual([
                    expect.stringMatching(/^dojo_session=[^;]+/),
                ]);
                return signUpResponse;
            });

            await test.step("Check the attributes of the cookie", async () => {
                checkSessionCookieAttributes(response);
            });
        },
    );

    test(
        "[API-0404] Signed-in requests don't renew the session cookie",
        { tag: ["@api", "@session"] },
        async ({ studentApi }) => {
            await test.step("Enrol in the demo course with `POST /api/courses/demo-playwright/enroll`", async () => {
                const response = await studentApi.enrolments.enrolRequest(
                    demoCourse.id,
                );

                expect(response.status()).toBe(200);
                expect(setCookieHeaders(response)).toEqual([]);
            });

            await test.step("Send `GET /api/admin/courses`", async () => {
                const response =
                    await studentApi.courses.getAdminCoursesRequest();

                expect(response.status()).toBe(403);
                expect(await response.json()).toEqual({
                    error: messages.adminRightsRequired,
                });
                expect(setCookieHeaders(response)).toEqual([]);
            });
        },
    );
});
