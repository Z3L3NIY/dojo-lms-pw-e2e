// plan: specs/accounts-gaps.plan.md
import { demoCourse, messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Deleted user's open page", () => {
    test.use({
        ignoredConsoleErrors: [
            [
                {
                    message: "status of 401",
                    url: "/progress",
                    reason: "A deleted user can't mark a chapter as read",
                },
            ],
            { scope: "test" },
        ],
    });

    test(
        "[E2E-1702] A deleted user's open lesson rejects the next action, and a reload asks to sign in",
        { tag: ["@e2e", "@user-deletion"] },
        async ({
            page,
            signedInStudent,
            studentApi,
            adminApi,
            lessonPage,
            signInPage,
        }) => {
            const chapterId =
                await test.step("Enrol the student in the demo course", async () => {
                    await studentApi.enrolments.enrol(demoCourse.id);
                    const { chapters } = await studentApi.courses.getCourse(
                        demoCourse.id,
                    );
                    return String(chapters[0]?.id);
                });

            const lessonUrl = `/learn/${demoCourse.id}/${chapterId}`;

            await test.step("Open the lesson", async () => {
                await lessonPage.openById(demoCourse.id, chapterId);

                await expect(lessonPage.header.locators.username).toHaveText(
                    signedInStudent.name,
                );
                await expect(
                    lessonPage.header.locators.signOutButton,
                ).toBeVisible();
                await expect(
                    lessonPage.locators.markAsReadButton,
                ).toBeVisible();
            });

            await test.step("Delete the student through the API, then click `Позначити як прочитане`", async () => {
                await adminApi.users.deleteUser(signedInStudent.id);
                await lessonPage.attemptMarkAsRead();

                await expect(lessonPage.locators.readMarkError).toHaveText(
                    messages.signInRequired,
                );
                await expect(page).toHaveURL(lessonUrl);
            });

            await test.step("Reload the page", async () => {
                await lessonPage.reload();

                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.heading).toBeVisible();
                await expect(
                    signInPage.header.locators.signInLink,
                ).toBeVisible();
                await expect(
                    signInPage.header.locators.signUpLink,
                ).toBeVisible();
                await expect(signInPage.header.locators.username).toBeHidden();
                await expect(
                    signInPage.header.locators.signOutButton,
                ).toBeHidden();
            });
        },
    );
});
