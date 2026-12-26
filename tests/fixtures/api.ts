import { request, type APIRequestContext } from "@playwright/test";
import {
    AttachmentController,
    ChapterController,
    CourseController,
    EnrolmentController,
    ExerciseController,
    HomeworkController,
    UserController,
    type Credentials,
} from "@api";
import { env } from "@config";
import { seededUsers } from "@data";
import { getSession } from "@utils";
import { test as base, type RegisteredStudent } from "./auth";

/** The only place where controllers are constructed for tests. */
const createControllers = (context: APIRequestContext) => ({
    users: new UserController(context),
    courses: new CourseController(context),
    enrolments: new EnrolmentController(context),
    chapters: new ChapterController(context),
    exercises: new ExerciseController(context),
    homework: new HomeworkController(context),
    attachments: new AttachmentController(context),
});

/** All controllers, sharing one session. */
export type Api = ReturnType<typeof createControllers>;

type ApiFixtures = {
    /** The seeded admin. Never sign out: parallel tests share the session. */
    adminApi: Api;
    /** The test's new student, the same one as `registeredStudent` and `signedInStudent`. */
    studentApi: Api;
    /** Starts without a session. Signing in or up gives it one. */
    guestApi: Api;
    /** Any other user, with a request context of its own. Without a user: another guest. */
    openApiAs: (user?: Credentials | RegisteredStudent) => Promise<Api>;
};

export const test = base.extend<ApiFixtures>({
    openApiAs: async ({}, use) => {
        const contexts: APIRequestContext[] = [];

        await use(async (user) => {
            const context = await request.newContext({
                baseURL: env.BASE_URL,
                storageState: user && (await sessionOf(user)),
            });
            contexts.push(context);
            return createControllers(context);
        });

        for (const context of contexts) await context.dispose();
    },

    adminApi: async ({ openApiAs }, use) => {
        await use(await openApiAs(seededUsers.admin));
    },
    studentApi: async ({ openApiAs, registeredStudent }, use) => {
        await use(await openApiAs(registeredStudent));
    },
    guestApi: async ({ openApiAs }, use) => {
        await use(await openApiAs());
    },
});

async function sessionOf(user: Credentials | RegisteredStudent) {
    return "session" in user ? user.session : getSession(user);
}
