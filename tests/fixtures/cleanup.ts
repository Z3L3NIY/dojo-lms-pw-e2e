import {
    test as base,
    request,
    type APIRequestContext,
    type APIResponse,
} from "@playwright/test";
import { CourseController, UserController } from "@api";
import { env } from "@config";
import { seededUsers } from "@data";
import { getSession } from "@utils";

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
