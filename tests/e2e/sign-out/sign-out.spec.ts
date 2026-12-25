// plan: specs/sign-out.plan.md
import type { Page } from "@playwright/test";
import { messages } from "@data";
import { expect, test } from "@fixtures";
import { demoCourse } from "./sign-out.data";

/** Holds the answers to matching requests until `release` is called. */
async function holdResponses(
    page: Page,
    matches: (pathname: string) => boolean,
) {
    const heldPaths: string[] = [];
    let release!: () => void;
    const released = new Promise<void>((resolve) => {
        release = resolve;
    });

    await page.route(
        (url) => matches(url.pathname),
        async (route) => {
            heldPaths.push(new URL(route.request().url()).pathname);
            await released;
            await route.continue();
        },
    );

    return { heldPaths, release };
}

test.describe("Signing out", () => {
    test(
        "[E2E-0301] User can sign out",
        { tag: ["@e2e", "@sign-out"] },
        async ({
            page,
            signedInStudent,
            dashboardPage,
            signInPage,
            openBrowserAs,
        }) => {
            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(dashboardPage.header.locators.username).toHaveText(
                    signedInStudent.name,
                );
            });

            await test.step("Sign out", async () => {
                await dashboardPage.header.signOut();

                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.heading).toBeVisible();
            });

            await test.step("The header shows the guest links only", async () => {
                const header = signInPage.header.locators;
                await expect(header.signInLink).toBeVisible();
                await expect(header.signUpLink).toBeVisible();
                await expect(header.username).toBeHidden();
                await expect(header.signOutButton).toBeHidden();
                await expect(header.dashboardLink).toBeHidden();
            });

            await test.step("The old session no longer opens the dashboard", async () => {
                const oldSession = await openBrowserAs(signedInStudent);
                await oldSession.dashboardPage.open();

                await expect(oldSession.page).toHaveURL("/sign-in");
            });
        },
    );

    test.describe("in a second tab", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 401",
                        url: `/api/courses/${demoCourse.id}/enroll`,
                        reason: "Enrolling after sign-out is rejected with 401",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-0302] Action in a second tab after sign-out asks the user to sign in",
            { tag: ["@e2e", "@sign-out"] },
            async ({ page, signedInStudent, dashboardPage, openNewTab }) => {
                await test.step("Open `/dashboard`", async () => {
                    await dashboardPage.open();
                    await expect(
                        dashboardPage.header.locators.username,
                    ).toHaveText(signedInStudent.name);
                });

                const secondTab =
                    await test.step("Open `/courses/demo-playwright` in a second tab", async () => {
                        const tab = await openNewTab();
                        await tab.coursePage.openById(demoCourse.id);
                        await expect(
                            tab.coursePage.locators.enrolButton,
                        ).toBeVisible();
                        return tab;
                    });

                const { coursePage } = secondTab;
                const header = coursePage.header.locators;

                await test.step("In the first tab, click the header button `Вийти`", async () => {
                    await dashboardPage.header.signOut();
                    await expect(page).toHaveURL("/sign-in");
                });

                await test.step("Look at the second tab", async () => {
                    await expect(header.username).toHaveText(
                        signedInStudent.name,
                    );
                    await expect(header.signOutButton).toBeVisible();
                });

                await test.step("In the second tab, click `Записатися на курс`", async () => {
                    await coursePage.enrol();
                    await expect(coursePage.locators.errorMessage).toHaveText(
                        messages.signInRequired,
                    );
                    await expect(secondTab.page).toHaveURL(
                        `/courses/${demoCourse.id}`,
                    );
                    await expect(coursePage.locators.enrolButton).toBeVisible();
                    await expect(coursePage.locators.enrolButton).toBeEnabled();
                });

                await test.step("Reload the second tab", async () => {
                    await secondTab.page.reload();
                    await expect(secondTab.page).toHaveURL(
                        `/courses/${demoCourse.id}`,
                    );
                    await expect(header.signInLink).toBeVisible();
                    await expect(header.signUpLink).toBeVisible();
                    await expect(header.username).toBeHidden();
                    await expect(header.signOutButton).toBeHidden();
                });
            },
        );
    });

    test(
        "[E2E-0306] Going back after sign-out doesn't reopen the dashboard",
        { tag: ["@e2e", "@sign-out"] },
        async ({ page, signedInStudent, dashboardPage, signInPage }) => {
            await test.step("Open `/dashboard`", async () => {
                await dashboardPage.open();
                await expect(dashboardPage.header.locators.username).toHaveText(
                    signedInStudent.name,
                );
            });

            await test.step("Click the header button `Вийти`", async () => {
                await dashboardPage.header.signOut();
                await expect(page).toHaveURL("/sign-in");
            });

            const held =
                await test.step("Hold back the answers to `/dashboard` requests and go back in the browser", async () => {
                    const hold = await holdResponses(
                        page,
                        (pathname) => pathname === "/dashboard",
                    );
                    // Back is a navigation inside the app: no `load` event follows
                    await page.goBack({ waitUntil: "commit" });
                    // The checks below prove something only while the request is held
                    await expect
                        .poll(() => hold.heldPaths)
                        .toContain("/dashboard");

                    await expect(page).toHaveURL("/dashboard");
                    const header = dashboardPage.header.locators;
                    await expect(header.username).toBeHidden();
                    await expect(header.signOutButton).toBeHidden();
                    await expect(dashboardPage.locators.heading).toBeHidden();
                    return hold;
                });

            await test.step("Let the held request continue", async () => {
                held.release();

                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.heading).toBeVisible();
                const header = signInPage.header.locators;
                await expect(header.signInLink).toBeVisible();
                await expect(header.username).toBeHidden();
                await expect(header.signOutButton).toBeHidden();
            });
        },
    );

    test(
        "[E2E-0307] Going back after sign-out doesn't reopen a lesson",
        { tag: ["@e2e", "@sign-out"] },
        async ({
            page,
            signedInStudent,
            studentApi,
            dashboardPage,
            lessonPage,
            signInPage,
        }) => {
            const chapterHeading = lessonPage.chapterHeading(
                demoCourse.firstChapterTitle,
            );

            await test.step("Enrol the student in the demo course", async () => {
                await studentApi.enrolments.enrol(demoCourse.id);
            });

            const lessonUrl =
                await test.step("Open `/dashboard` and click `Продовжити →` on the course card", async () => {
                    await dashboardPage.open();
                    await dashboardPage
                        .courseCard(demoCourse.title)
                        .continueLearning();

                    await expect(page).toHaveURL(
                        new RegExp(`/learn/${demoCourse.id}/[^/]+$`),
                    );
                    await expect(chapterHeading).toBeVisible();
                    await expect(
                        lessonPage.header.locators.username,
                    ).toHaveText(signedInStudent.name);
                    return page.url();
                });

            await test.step("Click the header button `Вийти`", async () => {
                await lessonPage.header.signOut();
                await expect(page).toHaveURL("/sign-in");
            });

            const held =
                await test.step("Hold back the answers to `/learn/…` requests and go back in the browser", async () => {
                    const hold = await holdResponses(page, (pathname) =>
                        pathname.startsWith("/learn/"),
                    );
                    // Back is a navigation inside the app: no `load` event follows
                    await page.goBack({ waitUntil: "commit" });
                    // The checks below prove something only while the request is held
                    await expect
                        .poll(() => hold.heldPaths)
                        .toContain(new URL(lessonUrl).pathname);

                    await expect(page).toHaveURL(lessonUrl);
                    const header = lessonPage.header.locators;
                    await expect(header.username).toBeHidden();
                    await expect(header.signOutButton).toBeHidden();
                    await expect(chapterHeading).toBeHidden();
                    return hold;
                });

            await test.step("Let the held request continue", async () => {
                held.release();

                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.heading).toBeVisible();
                const header = signInPage.header.locators;
                await expect(header.signInLink).toBeVisible();
                await expect(header.username).toBeHidden();
                await expect(header.signOutButton).toBeHidden();
            });
        },
    );
});
