import { mergeTests, request, type BrowserContext } from "@playwright/test";
import {
    UserController,
    type Credentials,
    type SignUpData,
    type User,
} from "@api";
import { env } from "@config";
import { createStudentCredentials } from "@data";
import { getSession, type Session } from "@utils";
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
