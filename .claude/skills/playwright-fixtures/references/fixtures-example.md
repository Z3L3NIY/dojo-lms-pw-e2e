# Example — fixtures

The complete target code of `tests/fixtures/`, except `api.ts`. Checked on 2026-12-23 against the running app
(commit `40ea40e`), with type check and lint. When the real files exist, they are the reference and this file keeps only the specs.

The code relies on these parts, whose final form belongs to other skills:

- `@api` and `tests/fixtures/api.ts`: complete code in the `api-controller-creator` skill,
  `references/ExampleController.md`. The `…Request` methods return the raw response, so `cleanup.ts` can accept a 404.
- `@data`: `seededUsers`, `createStudentCredentials()`, `messages`.
- `env`: also `STUDENT_EMAIL`, `STUDENT_PASSWORD` and `FAIL_ON_CONSOLE_ERRORS: bool({ default: false })`.

## Page objects

`tests/fixtures/pages.ts`

```typescript
import { test as base, type Page } from "@playwright/test";
import { CoursesPage, DashboardPage, SignInPage, SignUpPage } from "@pages";

/** The only place where page objects are constructed. */
export const createPageObjects = (page: Page) => ({
    signInPage: new SignInPage(page),
    signUpPage: new SignUpPage(page),
    dashboardPage: new DashboardPage(page),
    coursesPage: new CoursesPage(page),
});

export type PageObjects = ReturnType<typeof createPageObjects>;

/** A page opened by a test, with its own page objects. */
export type Tab = PageObjects & { page: Page };

type PageFixtures = PageObjects & {
    pageObjects: PageObjects;
    /** Opens a second tab in the test's browser: same session, own page objects. */
    openNewTab: () => Promise<Tab>;
};

export const test = base.extend<PageFixtures>({
    pageObjects: async ({ page }, use) => {
        await use(createPageObjects(page));
    },

    signInPage: async ({ pageObjects }, use) => {
        await use(pageObjects.signInPage);
    },
    signUpPage: async ({ pageObjects }, use) => {
        await use(pageObjects.signUpPage);
    },
    dashboardPage: async ({ pageObjects }, use) => {
        await use(pageObjects.dashboardPage);
    },
    coursesPage: async ({ pageObjects }, use) => {
        await use(pageObjects.coursesPage);
    },

    openNewTab: async ({ context }, use) => {
        await use(async () => {
            const page = await context.newPage();
            return { page, ...createPageObjects(page) };
        });
    },
});
```

## Users and sessions

`tests/fixtures/auth.ts`

```typescript
import { mergeTests, request, type BrowserContext } from "@playwright/test";
import {
    UserController,
    type Credentials,
    type SignUpData,
    type User,
} from "@api";
import { createStudentCredentials } from "@data";
import { getSession, type Session } from "@utils";
import { env } from "../../app/config/env";
import { test as cleanupTest } from "./cleanup";
import { test as consoleTest } from "./console";
import { createPageObjects, type Tab } from "./pages";

export type RegisteredStudent = User & { password: string; session: Session };

type AuthOptions = {
    /** Seeded account the browser is signed in as. Without it, the test starts as a guest. */
    signedInAs: Credentials | undefined;
};

type AuthFixtures = {
    /** Unique credentials that nobody has registered. */
    unregisteredStudent: SignUpData;
    /** A new student, signed up through the API. The browser stays as it was. */
    registeredStudent: RegisteredStudent;
    /** A new student, signed in in the test's browser. */
    signedInStudent: RegisteredStudent;
    /** Opens a separate browser context signed in as another user. */
    openBrowserAs: (user: Credentials | RegisteredStudent) => Promise<Tab>;
};

// Extends the two tests whose fixtures it uses
const base = mergeTests(cleanupTest, consoleTest);

export const test = base.extend<AuthOptions & AuthFixtures>({
    signedInAs: [undefined, { option: true }],

    storageState: async ({ signedInAs, storageState }, use) => {
        await use(signedInAs ? await getSession(signedInAs) : storageState);
    },

    unregisteredStudent: async ({}, use) => {
        await use(createStudentCredentials());
    },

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

    signedInStudent: async (
        { context, registeredStudent, signedInAs },
        use,
    ) => {
        if (signedInAs) {
            throw new Error(
                "Use signedInAs or signedInStudent, not both. For two users in one test, use openBrowserAs.",
            );
        }
        await context.addCookies(registeredStudent.session.cookies);
        await use(registeredStudent);
    },

    openBrowserAs: async ({ browser, consoleErrors }, use) => {
        const contexts: BrowserContext[] = [];

        await use(async (user) => {
            const context = await browser.newContext({
                storageState:
                    "session" in user ? user.session : await getSession(user),
            });
            contexts.push(context);
            consoleErrors.track(context);

            const page = await context.newPage();
            return { page, ...createPageObjects(page) };
        });

        for (const context of contexts) await context.close();
    },
});
```

Two workers may renew the same session at once. That's safe: signing in again doesn't end earlier sessions, and a file
that is only half written counts as missing.

`app/utils/session/session.ts`

```typescript
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { request, type APIRequestContext } from "@playwright/test";
import { UserController, type Credentials } from "@api";
import { env } from "../../config/env";

export type Session = Awaited<ReturnType<APIRequestContext["storageState"]>>;

const authFolder = path.resolve(import.meta.dirname, "../../../.auth");

/** Returns a working session of a seeded account: the cached one, or a new one if it's missing or no longer valid. */
export async function getSession(credentials: Credentials): Promise<Session> {
    const file = path.join(authFolder, `${credentials.email}.json`);
    const cached = await readSession(file);

    if (cached && (await isSessionValid(cached))) return cached;
    return createSession(credentials, file);
}

/** A missing file, or one that the other worker is still writing, counts as "no session". */
async function readSession(file: string): Promise<Session | undefined> {
    try {
        return JSON.parse(await readFile(file, "utf-8")) as Session;
    } catch {
        return undefined;
    }
}

/** The dashboard answers 200 to any signed-in user and redirects (307) everyone else to /sign-in. */
async function isSessionValid(session: Session): Promise<boolean> {
    const api = await request.newContext({
        baseURL: env.BASE_URL,
        storageState: session,
    });
    try {
        const response = await api.get("/dashboard", { maxRedirects: 0 });
        return response.status() === 200;
    } finally {
        await api.dispose();
    }
}

async function createSession(
    credentials: Credentials,
    file: string,
): Promise<Session> {
    const api = await request.newContext({ baseURL: env.BASE_URL });
    try {
        await new UserController(api).signIn(credentials);
        await mkdir(authFolder, { recursive: true });
        return await api.storageState({ path: file });
    } finally {
        await api.dispose();
    }
}
```

## Cleanup

`tests/fixtures/cleanup.ts`

```typescript
import {
    test as base,
    request,
    type APIRequestContext,
    type APIResponse,
} from "@playwright/test";
import { CourseController, UserController } from "@api";
import { seededUsers } from "@data";
import { getSession } from "@utils";
import { env } from "../../app/config/env";

type Cleanup = {
    addUser: (userId: string) => void;
    addCourse: (courseId: string) => void;
};

type CleanupFixtures = {
    /** Deletes what was registered after the test, newest first. */
    cleanup: Cleanup;
};

type Deletion = {
    item: string;
    remove: (api: APIRequestContext) => Promise<APIResponse>;
};

export const test = base.extend<CleanupFixtures>({
    cleanup: async ({}, use) => {
        const deletions: Deletion[] = [];

        await use({
            addUser: (userId) => {
                deletions.push({
                    item: `user ${userId}`,
                    remove: (api) =>
                        new UserController(api).deleteUserRequest(userId),
                });
            },
            addCourse: (courseId) => {
                deletions.push({
                    item: `course ${courseId}`,
                    remove: (api) =>
                        new CourseController(api).deleteCourseRequest(courseId),
                });
            },
        });

        if (deletions.length > 0) await deleteAll(deletions.reverse());
    },
});

/** Tries every deletion, then reports all failures together. */
async function deleteAll(deletions: Deletion[]): Promise<void> {
    const failures: string[] = [];
    // Its own context: works even if the test signed out or ran as a student
    const api = await request.newContext({
        baseURL: env.BASE_URL,
        storageState: await getSession(seededUsers.admin),
    });

    try {
        for (const { item, remove } of deletions) {
            try {
                const response = await remove(api);
                // 404: the test has already deleted it
                if (![200, 404].includes(response.status())) {
                    failures.push(
                        `${item}: ${response.status()} ${await response.text()}`,
                    );
                }
            } catch (error) {
                failures.push(`${item}: ${String(error)}`);
            }
        }
    } finally {
        await api.dispose();
    }

    if (failures.length > 0) {
        throw new Error(`Cleanup failed:\n${failures.join("\n")}`);
    }
}
```

## Console errors

`tests/fixtures/console.ts`

```typescript
import { test as base, type BrowserContext } from "@playwright/test";
import { knownConsoleErrors, matchesRule, type ConsoleErrorRule } from "@utils";
import { env } from "../../app/config/env";

type ConsoleOptions = {
    /** Makes unignored console errors fail the test. */
    failOnConsoleErrors: boolean;
    /** Errors the test provokes on purpose, on top of `knownConsoleErrors`. */
    ignoredConsoleErrors: ConsoleErrorRule[];
};

type ConsoleFixtures = {
    consoleErrors: {
        errors: string[];
        /** Records the errors of every page in the context. */
        track: (context: BrowserContext) => void;
    };
};

export const test = base.extend<ConsoleOptions & ConsoleFixtures>({
    failOnConsoleErrors: [env.FAIL_ON_CONSOLE_ERRORS, { option: true }],
    ignoredConsoleErrors: [[], { option: true }],

    consoleErrors: async (
        { failOnConsoleErrors, ignoredConsoleErrors },
        use,
        testInfo,
    ) => {
        const errors: string[] = [];
        const rules = [...knownConsoleErrors, ...ignoredConsoleErrors];
        const record = (message: string, source: string) => {
            if (rules.some((rule) => matchesRule(rule, message, source))) {
                return;
            }
            errors.push(`${message}\nSource: ${source}`);
        };

        await use({
            errors,
            track: (context) => {
                context.on("console", (message) => {
                    if (message.type() !== "error") return;
                    record(message.text(), message.location().url);
                });
                context.on("weberror", (webError) => {
                    const { name, message } = webError.error();
                    record(
                        `${name}: ${message}`,
                        webError.page()?.url() ?? "unknown page",
                    );
                });
            },
        });

        if (errors.length === 0) return;

        const report = `${errors.length} console error(s):\n\n${errors.join("\n\n")}`;
        testInfo.annotations.push({
            type: "console errors",
            description: report,
        });
        await testInfo.attach("console-errors.txt", {
            body: report,
            contentType: "text/plain",
        });

        // Don't hide the real failure of a test that has already failed
        const passedSoFar = testInfo.status === testInfo.expectedStatus;
        if (failOnConsoleErrors && passedSoFar) throw new Error(report);
    },

    // Tracks every browser test without `auto`, which would also start a browser for API specs
    context: async ({ context, consoleErrors }, use) => {
        consoleErrors.track(context);
        await use(context);
    },
});
```

`app/utils/console/consoleErrorRules.ts`

```typescript
export type ConsoleErrorRule = {
    /** Text, or part of it. */
    message: string | RegExp;
    /** URL of the failed resource or script, or part of it. */
    url?: string | RegExp;
    /** Why this error is expected. */
    reason: string;
};

export function matchesRule(
    rule: ConsoleErrorRule,
    message: string,
    url: string,
): boolean {
    return (
        matches(rule.message, message) &&
        (rule.url === undefined || matches(rule.url, url))
    );
}

function matches(pattern: string | RegExp, value: string): boolean {
    return typeof pattern === "string"
        ? value.includes(pattern)
        : value.search(pattern) !== -1;
}
```

`app/utils/console/knownConsoleErrors.ts`

```typescript
import type { ConsoleErrorRule } from "./consoleErrorRules";

/** Errors ignored in every test. Add one only if it isn't an app bug and can appear anywhere. */
export const knownConsoleErrors: ConsoleErrorRule[] = [];
```

## Barrels

`app/utils/index.ts`

```typescript
export { getSession, type Session } from "./session/session";
export { matchesRule } from "./console/consoleErrorRules";
export type { ConsoleErrorRule } from "./console/consoleErrorRules";
export { knownConsoleErrors } from "./console/knownConsoleErrors";
```

`tests/fixtures/index.ts`

```typescript
import { mergeTests } from "@playwright/test";
import { test as apiTest } from "./api";
import { test as authTest } from "./auth";
import { test as cleanupTest } from "./cleanup";
import { test as consoleTest } from "./console";
import { test as pagesTest } from "./pages";

export const test = mergeTests(
    pagesTest,
    authTest,
    cleanupTest,
    consoleTest,
    apiTest,
);
export { expect } from "@playwright/test";
```

## Use in specs

A user created through the UI, registered for cleanup:

`tests/e2e/sign-up/sign-up.spec.ts`

```typescript
import { expect, test } from "@fixtures";

test.describe("Successful sign-up", () => {
    test(
        "[E2E-0101] Sign up with valid data",
        { tag: ["@e2e", "@sign-up"] },
        async ({ page, signUpPage, unregisteredStudent, cleanup }) => {
            await test.step("Sign up", async () => {
                await signUpPage.open();
                const userId = await signUpPage.signUp(unregisteredStudent);
                cleanup.addUser(userId);
            });

            await test.step("The dashboard opens", async () => {
                await expect(page).toHaveURL("/dashboard");
                await expect(signUpPage.header.locators.username).toHaveText(
                    unregisteredStudent.name,
                );
            });
        },
    );
});
```

A rejected request, with its console error declared:

`tests/e2e/sign-in/sign-in-errors.spec.ts`

```typescript
import { messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Rejected sign-in", () => {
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
        "[E2E-0205] Unregistered email is rejected",
        { tag: ["@e2e", "@sign-in"] },
        async ({ signInPage, unregisteredStudent }) => {
            await test.step("Sign in with an unregistered email", async () => {
                await signInPage.open();
                await signInPage.signIn(unregisteredStudent);
            });

            await test.step("The error message appears", async () => {
                await expect(signInPage.locators.errorMessage).toHaveText(
                    messages.invalidCredentials,
                );
            });
        },
    );
});
```

A second tab with the same session:

`tests/e2e/session/session.spec.ts`

```typescript
import { expect, test } from "@fixtures";

test.describe("Session in several tabs", () => {
    test(
        "[E2E-0402] Session is shared with a new tab",
        { tag: ["@e2e", "@session"] },
        async ({ dashboardPage, signedInStudent, openNewTab }) => {
            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(dashboardPage.header.locators.username).toHaveText(
                    signedInStudent.name,
                );
            });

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
