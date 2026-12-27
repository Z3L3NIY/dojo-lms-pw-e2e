// plan: specs/interface.plan.md
import type { Locator } from "@playwright/test";
import { createStudentCredentials, messages } from "@data";
import {
    expect,
    test,
    type Cleanup,
    type PageObjects,
    type RegisteredStudent,
} from "@fixtures";
import { abortedRequest } from "./interface.data";

type Setup = Pick<PageObjects, "signInPage" | "signUpPage"> & {
    registeredStudent: RegisteredStudent;
    cleanup: Cleanup;
};

type AccountForm = {
    open: () => Promise<void>;
    fill: () => Promise<void>;
    button: Locator;
    errorMessage: Locator;
    click: () => Promise<void>;
    expectInput: () => Promise<void>;
    retry: () => Promise<void>;
};

const accountCases = [
    {
        testId: "E2E-1901",
        title: "Sign-up keeps the input on a network error",
        route: "/sign-up",
        request: "/api/auth/sign-up",
        buttonName: "Зареєструватися",
        form: ({ signUpPage, cleanup }: Setup): AccountForm => {
            const student = createStudentCredentials({ name: "Мережа Тест" });
            const { locators } = signUpPage;
            return {
                open: () => signUpPage.open(),
                fill: () => signUpPage.fillForm(student),
                button: locators.signUpButton,
                errorMessage: locators.errorMessage,
                click: () => signUpPage.submit(),
                expectInput: async () => {
                    await expect(locators.nameInput).toHaveValue(student.name);
                    await expect(locators.emailInput).toHaveValue(
                        student.email,
                    );
                    await expect(locators.passwordInput).toHaveValue(
                        student.password,
                    );
                },
                retry: async () => {
                    cleanup.addUser(
                        await signUpPage.getUserIdAfter(() =>
                            signUpPage.submit(),
                        ),
                    );
                },
            };
        },
    },
    {
        testId: "E2E-1902",
        title: "Sign-in keeps the input on a network error",
        route: "/sign-in",
        request: "/api/auth/sign-in",
        buttonName: "Увійти",
        form: ({ signInPage, registeredStudent }: Setup): AccountForm => {
            const { locators } = signInPage;
            return {
                open: () => signInPage.open(),
                fill: () => signInPage.fillForm(registeredStudent),
                button: locators.signInButton,
                errorMessage: locators.errorMessage,
                click: () => signInPage.submit(),
                expectInput: async () => {
                    await expect(locators.emailInput).toHaveValue(
                        registeredStudent.email,
                    );
                    await expect(locators.passwordInput).toHaveValue(
                        registeredStudent.password,
                    );
                },
                retry: () => signInPage.submit(),
            };
        },
    },
];

test.describe("No response in the account forms", () => {
    test.use({
        ignoredConsoleErrors: [
            [abortedRequest(/\/api\/auth\/sign-(up|in)$/)],
            { scope: "test" },
        ],
    });

    for (const row of accountCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({
                signInPage,
                signUpPage,
                registeredStudent,
                cleanup,
                abortRequests,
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
                    await form.fill();
                });

                const aborted =
                    await test.step(`Make \`POST ${row.request}\` get no response, and click \`${row.buttonName}\``, async () => {
                        const requests = await abortRequests(
                            "POST",
                            row.request,
                        );
                        await form.click();
                        await expect(form.errorMessage).toHaveText(
                            messages.networkError,
                        );
                        await expect(form.button).toBeEnabled();
                        await expect(form.button).toHaveText(row.buttonName);
                        await form.expectInput();
                        await expect(page).toHaveURL(row.route);
                        return requests;
                    });

                await test.step("Restore the network and click the button again", async () => {
                    aborted.restore();
                    await form.retry();
                    await expect(page).toHaveURL("/dashboard");
                });
            },
        );
    }
});
