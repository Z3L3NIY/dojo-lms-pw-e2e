// plan: specs/accounts-gaps.plan.md
import { messages, seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("Rejected deletion", () => {
    test(
        "[API-1705] Admin can't delete their own account",
        { tag: ["@api", "@user-deletion"] },
        async ({ guestApi }) => {
            // Risk: the seeded admin is the only one. If the app stops answering 409, this test deletes the admin,
            // and every later test that needs the admin fails, cleanup included, until the next run.
            // A session of its own: the cached admin session is shared and stays untouched.
            const { id } =
                await test.step("Sign in as the seeded admin in a guest context", async () =>
                    guestApi.users.signIn(seededUsers.admin));

            await test.step("Send the deletion of the admin's own ID", async () => {
                const response = await guestApi.users.deleteUserRequest(id);

                expect(response.status()).toBe(409);
                expect(await response.json()).toEqual({
                    error: messages.ownAccountDeletion,
                });
            });

            await test.step("Send `GET /api/admin/courses` with the same session", async () => {
                const response =
                    await guestApi.courses.getAdminCoursesRequest();

                expect(response.status()).toBe(200);
            });
        },
    );

    test(
        "[API-1706] Deleting an unknown user answers 404",
        { tag: ["@api", "@user-deletion"] },
        async ({ adminApi }) => {
            await test.step("Delete an unknown ID as the admin", async () => {
                const response = await adminApi.users.deleteUserRequest(
                    "00000000-0000-4000-8000-000000000000",
                );

                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.accountNotFound,
                });
            });
        },
    );
});
