import type { APIResponse } from "@playwright/test";
import type { ExerciseData, RequestOptions } from "@api";
import { createCourseData, createStudentCredentials, demoCourse } from "@data";
import type { Api, Cleanup } from "@fixtures";
import type { OwnCourse } from "./own-course";

/** The largest JSON body that the app accepts: 128 KiB, in bytes. */
export const maxBodySize = 128 * 1024;

/** The body as JSON of exactly `size` bytes, with an extra field `pad`, which the app ignores. */
export function padToSize(body: object, size: number): string {
    const missing =
        size - Buffer.byteLength(JSON.stringify({ ...body, pad: "" }));
    // Cyrillic, 2 bytes each: the text has about half as many characters as bytes
    const pad = "я".repeat(Math.floor(missing / 2)) + "x".repeat(missing % 2);
    return JSON.stringify({ ...body, pad });
}

export const createUnknownId = (): string => `unknown-${crypto.randomUUID()}`;

export const securityHeaders = {
    "x-content-type-options": "nosniff",
    "x-frame-options": "SAMEORIGIN",
    "referrer-policy": "same-origin",
};

/** The headers of an API response that isn't cached. */
export const uncachedSecurityHeaders = {
    ...securityHeaders,
    "cache-control": "private, no-store",
};

/** The path of the first script that the page's HTML loads. */
export function findScriptPath(html: string): string {
    const match = /\/_next\/static\/[^"'\\\s]+\.js/.exec(html);
    if (!match) throw new Error("The page loads no script from /_next/static");
    return match[0];
}

/** The demo course's first chapter and one of its exercises. Only reads. */
export async function readDemoLesson(adminApi: Api) {
    const { chapters } = await adminApi.courses.getCourse(demoCourse.id);
    const [chapter] = chapters;
    if (!chapter) throw new Error("The demo course has no chapters");
    const {
        exercises: [exercise],
    } = await adminApi.chapters.getChapter(demoCourse.id, chapter.id);
    if (!exercise) throw new Error("The demo chapter has no exercises");
    return { chapterId: chapter.id, exerciseId: exercise.id };
}

export const quizBody: ExerciseData = {
    title: "QA Quiz",
    kind: "QUIZ",
    prompt: "p",
    options: ["a", "b"],
    answer: 0,
};

type JsonRoute = {
    name: string;
    /** Only the admin may send it. */
    adminOnly: boolean;
    validBody: (own: OwnCourse) => object;
    send: (
        api: Api,
        own: OwnCourse,
        body: unknown,
        options: RequestOptions,
        cleanup: Cleanup,
    ) => Promise<APIResponse>;
};

/** The routes that read a JSON body, R01 to R16 of the plan. */
export const jsonRoutes: JsonRoute[] = [
    {
        name: "R01 `POST /api/auth/sign-up`",
        adminOnly: false,
        validBody: () => createStudentCredentials({ name: "QA" }),
        send: async (api, _, body, options, cleanup) => {
            const response = await api.users.signUpRequest(body, options);
            await cleanup.addUserFrom(response);
            return response;
        },
    },
    {
        name: "R02 `POST /api/auth/sign-in`",
        adminOnly: false,
        validBody: () => {
            const { email, password } = createStudentCredentials();
            return { email, password };
        },
        send: (api, _, body, options) => api.users.signInRequest(body, options),
    },
    {
        name: "R03 `POST /api/courses`",
        adminOnly: true,
        validBody: () => ({ title: createCourseData().title }),
        send: async (api, _, body, options, cleanup) => {
            const response = await api.courses.createCourseRequest(
                body,
                options,
            );
            await cleanup.addCourseFrom(response);
            return response;
        },
    },
    {
        name: "R04 `PATCH C`",
        adminOnly: true,
        validBody: () => ({ title: "QA Changed" }),
        send: (api, own, body, options) =>
            api.courses.updateCourseRequest(own.courseId, body, options),
    },
    {
        name: "R05 `POST C/students`",
        adminOnly: true,
        validBody: (own) => ({ email: own.studentEmail }),
        send: (api, own, body, options) =>
            api.enrolments.addStudentRequest(own.courseId, body, options),
    },
    {
        name: "R06 `DELETE C/students`",
        adminOnly: true,
        validBody: (own) => ({ email: own.studentEmail }),
        send: (api, own, body, options) =>
            api.enrolments.removeStudentRequest(own.courseId, body, options),
    },
    {
        name: "R07 `POST C/chapters`",
        adminOnly: true,
        validBody: () => ({ title: "QA Chapter" }),
        send: (api, own, body, options) =>
            api.chapters.createChapterRequest(own.courseId, body, options),
    },
    {
        name: "R08 `PATCH H`",
        adminOnly: true,
        validBody: () => ({ title: "QA Changed" }),
        send: (api, own, body, options) =>
            api.chapters.updateChapterRequest(
                own.courseId,
                own.chapterId,
                body,
                options,
            ),
    },
    {
        name: "R09 `POST C/chapters/reorder`",
        adminOnly: true,
        validBody: (own) => ({ ids: [own.chapterId] }),
        send: (api, own, body, options) =>
            api.chapters.reorderChaptersRequest(own.courseId, body, options),
    },
    {
        name: "R10 `POST E`",
        adminOnly: true,
        validBody: () => quizBody,
        send: (api, own, body, options) =>
            api.exercises.createExerciseRequest(
                own.courseId,
                own.chapterId,
                body,
                options,
            ),
    },
    {
        name: "R11 `PATCH E/<quizId>`",
        adminOnly: true,
        validBody: () => quizBody,
        send: (api, own, body, options) =>
            api.exercises.updateExerciseRequest(
                own.courseId,
                own.chapterId,
                own.quizId,
                body,
                options,
            ),
    },
    {
        name: "R12 `POST E/reorder`",
        adminOnly: true,
        validBody: (own) => ({ ids: [own.quizId] }),
        send: (api, own, body, options) =>
            api.exercises.reorderExercisesRequest(
                own.courseId,
                own.chapterId,
                body,
                options,
            ),
    },
    {
        name: "R13 `PATCH C/reviews/<submissionId>`",
        adminOnly: true,
        validBody: () => ({ status: "ACCEPTED", feedback: "" }),
        send: (api, own, body, options) =>
            api.homework.reviewHomeworkRequest(
                own.courseId,
                own.submissionId,
                body,
                options,
            ),
    },
    {
        name: "R14 `POST E/<quizId>/attempt`",
        adminOnly: false,
        validBody: () => ({ answer: 0 }),
        send: (api, own, body, options) =>
            api.exercises.attemptExerciseRequest(
                own.courseId,
                own.chapterId,
                own.quizId,
                body,
                options,
            ),
    },
    {
        name: "R15 `POST H/progress`",
        adminOnly: false,
        validBody: () => ({ done: true }),
        send: (api, own, body, options) =>
            api.chapters.setProgressRequest(
                own.courseId,
                own.chapterId,
                body,
                options,
            ),
    },
    {
        name: "R16 `POST H/homework`",
        adminOnly: false,
        validBody: () => ({ content: "Відповідь" }),
        send: (api, own, body, options) =>
            api.homework.submitHomeworkRequest(
                own.courseId,
                own.chapterId,
                body,
                options,
            ),
    },
];

/** A published course with one chapter and an uploaded file, for the read routes. */
export type ReadTarget = {
    courseId: string;
    chapterId: string;
    fileId: string;
};

type ReadRoute = {
    name: string;
    sender: "guestApi" | "adminApi" | "studentApi";
    send: (
        api: Api,
        target: ReadTarget,
        options?: RequestOptions,
    ) => Promise<APIResponse>;
};

/** The successful reads of the API, each with a sender who may. */
export const readRoutes: ReadRoute[] = [
    {
        name: "`GET /api/health` as a guest",
        sender: "guestApi",
        send: (api, _, options) => api.routes.getHealthRequest(options),
    },
    {
        name: "`GET /api/courses` as a guest",
        sender: "guestApi",
        send: (api, _, options) => api.courses.getCoursesRequest([], options),
    },
    {
        name: "`GET /api/courses/<courseId>` as a guest",
        sender: "guestApi",
        send: (api, { courseId }, options) =>
            api.courses.getCourseRequest(courseId, options),
    },
    {
        name: "`GET /api/admin/courses` as the admin",
        sender: "adminApi",
        send: (api, _, options) => api.courses.getAdminCoursesRequest(options),
    },
    {
        name: "`GET /api/admin/courses/<courseId>` as the admin",
        sender: "adminApi",
        send: (api, { courseId }, options) =>
            api.courses.getAdminCourseRequest(courseId, options),
    },
    {
        name: "`GET /api/admin/courses/<courseId>/chapters/<chapterId>` as the admin",
        sender: "adminApi",
        send: (api, { courseId, chapterId }, options) =>
            api.chapters.getAdminChapterRequest(courseId, chapterId, options),
    },
    {
        name: "`GET /api/courses/<courseId>/chapters/<chapterId>` as the student",
        sender: "studentApi",
        send: (api, { courseId, chapterId }, options) =>
            api.chapters.getChapterRequest(courseId, chapterId, options),
    },
    {
        name: "the file as the student",
        sender: "studentApi",
        send: (api, { courseId, fileId }, options) =>
            api.attachments.downloadAttachmentRequest(
                courseId,
                fileId,
                options,
            ),
    },
];
