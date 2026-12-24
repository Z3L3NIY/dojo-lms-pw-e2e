import { expect, test } from "@fixtures";

test.describe("Successful sign-up", () => {
    test(
        "[E2E-0103] Sign-up with valid name, email and password",
        { tag: ["@e2e", "@sign-up"] },
        async ({
            page,
            signUpPage,
            dashboardPage,
            unregisteredStudent,
            cleanup,
        }) => {
            await test.step("Sign up", async () => {
                await signUpPage.open();
                const userId = await signUpPage.signUp(unregisteredStudent);
                cleanup.addUser(userId);

                await expect(page).toHaveURL("/dashboard");
            });

            await test.step("The header shows the student's name and links", async () => {
                const header = dashboardPage.header.locators;
                await expect(header.username).toHaveText(
                    unregisteredStudent.name,
                );
                await expect(header.signOutButton).toBeVisible();
                await expect(header.dashboardLink).toBeVisible();
                await expect(header.signInLink).toBeHidden();
                await expect(header.signUpLink).toBeHidden();
                await expect(header.manageCoursesLink).toBeHidden();
            });

            await test.step("The dashboard greets the student", async () => {
                await expect(dashboardPage.locators.greeting).toContainText(
                    unregisteredStudent.name,
                );
            });
        },
    );

    test(
        "[E2E-0104] Sign-up with minimal lengths name (2) and password (8)",
        { tag: ["@e2e", "@sign-up"] },
        async ({
            page,
            signUpPage,
            dashboardPage,
            unregisteredStudent,
            cleanup,
        }) => {
            const shortestName = "Ян";
            const shortestPassword = "Temp123!";

            await test.step("Sign up with the shortest name and password", async () => {
                await signUpPage.open();
                const userId = await signUpPage.signUp({
                    ...unregisteredStudent,
                    name: shortestName,
                    password: shortestPassword,
                });
                cleanup.addUser(userId);
            });

            await test.step("The dashboard opens", async () => {
                await expect(page).toHaveURL("/dashboard");
                await expect(dashboardPage.header.locators.username).toHaveText(
                    shortestName,
                );
            });
        },
    );
});
