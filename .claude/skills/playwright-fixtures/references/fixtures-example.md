# Example — fixtures

Short templates. The real code is in `tests/fixtures/` and `app/utils/`; if they differ, the real code wins.

Shared code, read it in the real files:

| File                           | Holds                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------- |
| `tests/fixtures/pages.ts`      | `createPageObjects`, one fixture per page, `openNewTab`                         |
| `tests/fixtures/auth.ts`       | `signedInAs`, the student fixtures, `openBrowserAs`                             |
| `tests/fixtures/api.ts`        | controllers per user                                                            |
| `tests/fixtures/cleanup.ts`    | `cleanup.addUser`, `cleanup.addCourse`; copy one of them for a new kind of data |
| `tests/fixtures/console.ts`    | `consoleErrors` and its options                                                 |
| `tests/fixtures/network.ts`    | `apiRequests`, `holdResponses`                                                  |
| `tests/fixtures/index.ts`      | `mergeTests` of all of them, and `expect`                                       |
| `app/utils/session/session.ts` | `getSession`: cached sessions of seeded accounts                                |
| `app/utils/console/`           | `ConsoleErrorRule`, `matchesRule`, `knownConsoleErrors`                         |

## Registering a page

Both places in `tests/fixtures/pages.ts`:

```typescript
export const createPageObjects = (page: Page) => ({
    // …
    lessonPage: new LessonPage(page),
});

export const test = base.extend<PageFixtures>({
    // …
    lessonPage: async ({ pageObjects }, use) => {
        await use(pageObjects.lessonPage);
    },
});
```

## A fixture with setup and cleanup

`registeredStudent` from `tests/fixtures/auth.ts`: it takes its data and `cleanup` from other fixtures, registers what
it creates at once, and disposes of what it opened in `finally`.

```typescript
type AuthFixtures = {
    /** A new student, signed up through the API. The browser stays as it was. */
    registeredStudent: RegisteredStudent;
};

export const test = base.extend<AuthFixtures>({
    registeredStudent: async ({ unregisteredStudent, cleanup }, use) => {
        const api = await request.newContext({ baseURL: env.BASE_URL });
        try {
            const user = await new UserController(api).signUp(
                unregisteredStudent,
            );
            cleanup.addUser(user.id);

            await use({
                ...user,
                password: unregisteredStudent.password,
                session: await api.storageState(),
            });
        } finally {
            await api.dispose();
        }
    },
});
```

## Use in specs

Shortened from the real specs.

A user created through the UI, registered for cleanup (`tests/e2e/sign-up/sign-up.spec.ts`):

```typescript
import { expect, test } from "@fixtures";

test.describe("Successful sign-up", () => {
    test(
        "[E2E-0104] Sign-up with minimal lengths name (2) and password (8) signs the student in",
        { tag: ["@e2e", "@sign-up"] },
        async ({ page, signUpPage, unregisteredStudent, cleanup }) => {
            await test.step("Sign up", async () => {
                await signUpPage.open();
                const userId = await signUpPage.signUp({
                    ...unregisteredStudent,
                    name: "Ян",
                    password: "Temp123!",
                });
                cleanup.addUser(userId);

                await expect(page).toHaveURL("/dashboard");
            });
        },
    );
});
```

A rejected request, with its console error declared (`tests/e2e/sign-in/sign-in-errors.spec.ts`):

```typescript
import { messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Rejected sign-in", () => {
    test.describe("Wrong credentials", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 401",
                        url: "/api/auth/sign-in",
                        reason: "Wrong credentials are rejected with 401",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-0206] Sign-in with wrong password is rejected",
            { tag: ["@e2e", "@sign-in"] },
            async ({ page, signInPage, registeredStudent }) => {
                await test.step("Sign in with a wrong password", async () => {
                    await signInPage.open();
                    await signInPage.signIn({
                        email: registeredStudent.email,
                        password: "Wrong1234!",
                    });
                });

                await test.step("The error appears", async () => {
                    await expect(signInPage.locators.errorMessage).toHaveText(
                        messages.invalidCredentials,
                    );
                });

                await test.step("The user is still a guest after a reload", async () => {
                    await signInPage.reload();

                    await expect(page).toHaveURL("/sign-in");
                    await expect(
                        signInPage.header.locators.signInLink,
                    ).toBeVisible();
                });
            },
        );
    });
});
```

A second tab with the same session (`tests/e2e/session/session.spec.ts`):

```typescript
import { expect, test } from "@fixtures";

test.describe("Session persistence", () => {
    test(
        "[E2E-0401] Session survives reload and opening new tab",
        { tag: ["@e2e", "@session"] },
        async ({ signedInStudent, openNewTab }) => {
            await test.step("Open the dashboard in a new tab", async () => {
                const newTab = await openNewTab();
                await newTab.dashboardPage.open();

                await expect(newTab.page).toHaveURL("/dashboard");
                await expect(
                    newTab.dashboardPage.header.locators.username,
                ).toHaveText(signedInStudent.name);
            });
        },
    );
});
```
