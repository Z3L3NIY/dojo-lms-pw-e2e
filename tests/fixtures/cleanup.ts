import {
    test as base,
    request,
    type APIRequestContext,
    type APIResponse,
} from "@playwright/test";
import { CourseController, UserController, type User } from "@api";
import { env } from "@config";
import { seededUsers } from "@data";
import { getSession } from "@utils";

export type Cleanup = {
    /** Ignores `undefined`: the app didn't create a user. */
    addUser: (userId: string | undefined) => void;
    /** Registers and returns the user in a sign-up response, if the app created one. */
    addUserFrom: (response: APIResponse) => Promise<User | undefined>;
    /** Ignores `undefined`: the app didn't create a course. */
    addCourse: (courseId: string | undefined) => void;
    /** Registers the course in a create response, if the app created one. */
    addCourseFrom: (response: APIResponse) => Promise<void>;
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

        const addUser: Cleanup["addUser"] = (userId) => {
            if (userId === undefined) return;
            deletions.push({
                item: `user ${userId}`,
                remove: (api) =>
                    new UserController(api).deleteUserRequest(userId),
            });
        };

        const addCourse: Cleanup["addCourse"] = (courseId) => {
            if (courseId === undefined) return;
            deletions.push({
                item: `course ${courseId}`,
                remove: (api) =>
                    new CourseController(api).deleteCourseRequest(courseId),
            });
        };

        await use({
            addUser,
            addUserFrom: async (response) => {
                // An error may have a body that isn't JSON
                if (!response.ok()) return undefined;
                const { user } = (await response.json()) as { user?: User };
                addUser(user?.id);
                return user;
            },
            addCourse,
            addCourseFrom: async (response) => {
                // An error may have a body that isn't JSON
                if (!response.ok()) return;
                const { id } = (await response.json()) as { id: string };
                addCourse(id);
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
