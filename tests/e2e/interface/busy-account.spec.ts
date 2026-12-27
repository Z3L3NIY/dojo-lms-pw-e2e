// plan: specs/interface.plan.md
import type { Locator } from "@playwright/test";
import { createStudentCredentials } from "@data";
import {
    expect,
    test,
    type Cleanup,
    type PageObjects,
    type RegisteredStudent,
} from "@fixtures";
import { busyText } from "./interface.data";

type Setup = Pick<PageObjects, "signInPage" | "signUpPage"> & {
    registeredStudent: RegisteredStudent;
    cleanup: Cleanup;
};

type AccountForm = {
    open: () => Promise<void>;
    button: Locator;
    click: () => Promise<void>;
    pressEnterInPassword: () => Promise<void>;
    releaseAnswer: (release: () => void) => Promise<void>;
};

const accountCases = [
    {
        testId: "E2E-1925",
        title: "A running sign-up isn't repeated",
        route: "/sign-up",
        request: "/api/auth/sign-up",
        form: ({ signUpPage, cleanup }: Setup): AccountForm => ({
            open: async () => {
                await signUpPage.open();
                await signUpPage.fillForm(createStudentCredentials());
            },
            button: signUpPage.locators.submitButton,
            click: () => signUpPage.submit(),
            pressEnterInPassword: () => signUpPage.pressEnterInPassword(),
            releaseAnswer: async (release) => {
                cleanup.addUser(await signUpPage.getUserIdAfter(release));
            },
        }),
    },
    {
        testId: "E2E-1926",
        title: "A running sign-in isn't repeated",
        route: "/sign-in",
        request: "/api/auth/sign-in",
        form: ({ signInPage, registeredStudent }: Setup): AccountForm => ({
            open: async () => {
                await signInPage.open();
                await signInPage.fillForm(registeredStudent);
            },
            button: signInPage.locators.submitButton,
            click: () => signInPage.submit(),
            pressEnterInPassword: () => signInPage.pressEnterInPassword(),
            releaseAnswer: async (release) => release(),
        }),
    },
];

test.describe("A busy account form", () => {
    for (const row of accountCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({
                signInPage,
                signUpPage,
                registeredStudent,
                cleanup,
                holdResponses,
                apiRequests,
                page,
            }) => {
                const form = row.form({
                    signInPage,
                    signUpPage,
                    registeredStudent,
                    cleanup,
                });

                await test.step(`Open \`${row.route}\` and fill its form`, async () => {
                    await form.open();
                });

                const held =
                    await test.step("Hold the answer and click the button in the form", async () => {
                        const hold = await holdResponses(row.request);
                        await form.click();
                        await expect(form.button).toHaveText(busyText);
                        await expect(form.button).toBeDisabled();
                        return hold;
                    });

                await test.step("Click the disabled button again and press Enter in `Пароль`", async () => {
                    await signInPage.forceClick(form.button);
                    await form.pressEnterInPassword();
                });

                await test.step("Release the answer", async () => {
                    await form.releaseAnswer(held.release);
                    await expect(page).toHaveURL("/dashboard");
                    expect(
                        apiRequests.filter(
                            (request) => request === `POST ${row.request}`,
                        ),
                    ).toHaveLength(1);
                });
            },
        );
    }
});
