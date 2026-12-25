// plan: specs/sign-up.plan.md
import type { APIResponse } from "@playwright/test";
import type { User } from "@api";
import { createEmailOfLength, messages } from "@data";
import { expect, test } from "@fixtures";

/** The created user, if the response has one. It's registered for cleanup before any check. */
async function takeCreatedUser(
    response: APIResponse,
    cleanup: { addUser: (userId: string) => void },
): Promise<User | undefined> {
    const { user } = (await response.json()) as { user?: User };
    if (user) cleanup.addUser(user.id);
    return user;
}

test.describe("Successful sign-up", () => {
    test(
        "[API-0130] Sign-up creates a student even if the body asks for the admin role",
        { tag: ["@api", "@sign-up"] },
        async ({ guestApi, unregisteredStudent, cleanup }) => {
            await test.step("Sign up with `role`: `ADMIN` added to the body", async () => {
                const response = await guestApi.users.signUpRequest({
                    ...unregisteredStudent,
                    role: "ADMIN",
                });
                const user = await takeCreatedUser(response, cleanup);

                expect(response.status()).toBe(201);
                expect(user?.role).toBe("STUDENT");
            });

            await test.step("Send `GET /api/admin/courses` with the session from the sign-up", async () => {
                const response =
                    await guestApi.courses.getAdminCoursesRequest();

                expect(response.status()).toBe(403);
                expect(await response.json()).toEqual({
                    error: messages.adminRightsRequired,
                });
            });
        },
    );

    test(
        "[API-0131] Name is trimmed and email is stored in lower case",
        { tag: ["@api", "@sign-up"] },
        async ({ guestApi, unregisteredStudent, cleanup }) => {
            await test.step("Sign up with spaces around the name and upper-case letters in the e-mail", async () => {
                const email = unregisteredStudent.email.toUpperCase();
                const response = await guestApi.users.signUpRequest({
                    ...unregisteredStudent,
                    name: "  Planner One  ",
                    email,
                });
                const user = await takeCreatedUser(response, cleanup);

                expect(response.status()).toBe(201);
                expect(user?.name).toBe("Planner One");
                expect(user?.email).toBe(email.toLowerCase());
            });
        },
    );

    test(
        "[API-0132] Sign-up accepts the maximum lengths of name, email and password",
        { tag: ["@api", "@sign-up"] },
        async ({ guestApi, cleanup }) => {
            await test.step("Sign up with a name of 80, an e-mail of 254 and a password of 128 characters", async () => {
                const data = {
                    name: "a".repeat(80),
                    email: createEmailOfLength(254),
                    password: "p".repeat(128),
                };
                const response = await guestApi.users.signUpRequest(data);
                const user = await takeCreatedUser(response, cleanup);

                expect(response.status()).toBe(201);
                expect(user?.name).toBe(data.name);
                expect(user?.email).toBe(data.email);
            });
        },
    );
});
