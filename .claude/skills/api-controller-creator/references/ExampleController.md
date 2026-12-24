# Example — API controllers

Checked on 2026-12-23 against the running app, with type check and lint. When the real files exist, they win over the code here, and this file keeps
only short templates.

## Base class

`app/api/BaseController.ts`

```typescript
import type { APIRequestContext, APIResponse } from "@playwright/test";
import { env } from "../config/env";

export type RequestOptions = {
    /** Replaces a default header, or removes it with `undefined`. */
    headers?: { Origin?: string; "Content-Type"?: string; Cookie?: string };
};

type RequestContent = {
    /** JSON body. A string is sent unchanged, so it can be broken JSON. */
    data?: unknown;
    multipart?: NonNullable<
        Parameters<APIRequestContext["fetch"]>[1]
    >["multipart"];
    params?: Record<string, string>;
};

// The app's documented JSON API. The session is the `dojo_session` cookie of the request context.
export abstract class BaseController {
    protected readonly request: APIRequestContext;

    constructor(request: APIRequestContext) {
        this.request = request;
    }

    /** Sends one request with the headers the app requires, and returns the raw response. */
    protected async send(
        method: "GET" | "POST" | "PATCH" | "DELETE",
        url: string,
        { data, multipart, params }: RequestContent = {},
        { headers }: RequestOptions = {},
    ): Promise<APIResponse> {
        const allHeaders = {
            ...(method !== "GET" && { Origin: new URL(env.BASE_URL).origin }),
            ...(data !== undefined && { "Content-Type": "application/json" }),
            ...headers,
        };

        return this.request.fetch(url, {
            method,
            params,
            multipart,
            data: data === undefined ? undefined : toBody(data),
            headers: Object.fromEntries(
                Object.entries(allHeaders).filter(
                    (header): header is [string, string] =>
                        header[1] !== undefined,
                ),
            ),
        });
    }

    /** Fails with the server's answer, so a broken setup explains itself. */
    protected async checkStatus(
        response: APIResponse,
        expected: number,
    ): Promise<void> {
        if (response.status() === expected) return;
        throw new Error(
            `${response.url()} answered ${response.status()} instead of ${expected}: ${await response.text()}`,
        );
    }
}

/** A Buffer, because Playwright would turn the string `{bad` into the valid JSON `"{bad"`. */
function toBody(data: unknown): Buffer {
    return Buffer.from(typeof data === "string" ? data : JSON.stringify(data));
}
```

`headers` lists the three headers that matter to this app, so a typo or `origin` in lower case is a type error.

## `UserController`

`app/api/UserController.types.ts`

```typescript
export type Credentials = { email: string; password: string };

export type SignUpData = Credentials & { name: string };

export type User = {
    id: string;
    name: string;
    email: string;
    role: "ADMIN" | "STUDENT";
};
```

`app/api/UserController.ts`

```typescript
import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";
import type { Credentials, SignUpData, User } from "./UserController.types";

export class UserController extends BaseController {
    /** Also signs in: the request context gets the new user's session. */
    async signUp(data: SignUpData): Promise<User> {
        const response = await this.signUpRequest(data);
        await this.checkStatus(response, 201);
        const { user } = (await response.json()) as { user: User };
        return user;
    }

    async signUpRequest(
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("POST", "/api/auth/sign-up", { data }, options);
    }

    async signIn(credentials: Credentials): Promise<User> {
        const response = await this.signInRequest(credentials);
        await this.checkStatus(response, 200);
        const { user } = (await response.json()) as { user: User };
        return user;
    }

    async signInRequest(
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("POST", "/api/auth/sign-in", { data }, options);
    }

    async signOut(): Promise<void> {
        await this.checkStatus(await this.signOutRequest(), 200);
    }

    async signOutRequest(options?: RequestOptions): Promise<APIResponse> {
        return this.send("POST", "/api/auth/sign-out", {}, options);
    }

    async deleteUser(userId: string): Promise<void> {
        await this.checkStatus(await this.deleteUserRequest(userId), 200);
    }

    async deleteUserRequest(
        userId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("DELETE", `/api/users/${userId}`, {}, options);
    }
}
```

## `CourseController`

All the patterns: a query parameter, public and admin reads, create, update and delete.

`app/api/CourseController.types.ts`

```typescript
import type { Chapter } from "./ChapterController.types";

/** What tests send. The app fills in defaults for the optional fields. */
export type CourseData = {
    title: string;
    description?: string;
    category?: string;
    published?: boolean;
};

/** What the app returns. */
export type Course = {
    id: string;
    title: string;
    description: string;
    category: string;
    published: 0 | 1;
    created_at: number;
};

export type CatalogCourse = Course & { chapter_count: number };

/** Public view: published chapters only. */
export type CourseDetails = {
    course: Course;
    enrolled: boolean;
    chapters: Pick<Chapter, "id" | "title">[];
};

/** Admin view: drafts and all chapter fields. */
export type AdminCourseDetails = { course: Course; chapters: Chapter[] };
```

`Chapter` belongs to the chapters, so its type is in their file even before `ChapterController` exists:

`app/api/ChapterController.types.ts`

```typescript
export type Chapter = {
    id: string;
    course_id: string;
    title: string;
    notes: string;
    video_url: string;
    homework: string;
    position: number;
    published: 0 | 1;
};
```

`app/api/CourseController.ts`

```typescript
import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";
import type {
    AdminCourseDetails,
    CatalogCourse,
    Course,
    CourseData,
    CourseDetails,
} from "./CourseController.types";

export class CourseController extends BaseController {
    /** Published courses; `search` matches part of the title or description. */
    async getCourses(search?: string): Promise<CatalogCourse[]> {
        const response = await this.getCoursesRequest(search);
        await this.checkStatus(response, 200);
        return (await response.json()) as CatalogCourse[];
    }

    async getCoursesRequest(
        search?: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        const params = search === undefined ? undefined : { q: search };
        return this.send("GET", "/api/courses", { params }, options);
    }

    /** Drafts answer 404, even to the admin: use `getAdminCourse`. */
    async getCourse(courseId: string): Promise<CourseDetails> {
        const response = await this.getCourseRequest(courseId);
        await this.checkStatus(response, 200);
        return (await response.json()) as CourseDetails;
    }

    async getCourseRequest(
        courseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("GET", `/api/courses/${courseId}`, {}, options);
    }

    async getAdminCourses(): Promise<Course[]> {
        const response = await this.getAdminCoursesRequest();
        await this.checkStatus(response, 200);
        return (await response.json()) as Course[];
    }

    async getAdminCoursesRequest(
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("GET", "/api/admin/courses", {}, options);
    }

    async getAdminCourse(courseId: string): Promise<AdminCourseDetails> {
        const response = await this.getAdminCourseRequest(courseId);
        await this.checkStatus(response, 200);
        return (await response.json()) as AdminCourseDetails;
    }

    async getAdminCourseRequest(
        courseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("GET", `/api/admin/courses/${courseId}`, {}, options);
    }

    /** Returns the new course's ID. */
    async createCourse(data: CourseData): Promise<string> {
        const response = await this.createCourseRequest(data);
        await this.checkStatus(response, 201);
        const { id } = (await response.json()) as { id: string };
        return id;
    }

    async createCourseRequest(
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("POST", "/api/courses", { data }, options);
    }

    /** Needs every field: the app resets the ones left out, and that unpublishes the course. */
    async updateCourse(
        courseId: string,
        data: Required<CourseData>,
    ): Promise<void> {
        const response = await this.updateCourseRequest(courseId, data);
        await this.checkStatus(response, 200);
    }

    async updateCourseRequest(
        courseId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "PATCH",
            `/api/courses/${courseId}`,
            { data },
            options,
        );
    }

    async deleteCourse(courseId: string): Promise<void> {
        await this.checkStatus(await this.deleteCourseRequest(courseId), 200);
    }

    async deleteCourseRequest(
        courseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("DELETE", `/api/courses/${courseId}`, {}, options);
    }
}
```

## Uploads: `AttachmentController` (excerpt)

The only endpoint without a JSON body. The `…Request` method takes all form fields, so a test can leave out `file`.

`app/api/AttachmentController.types.ts`

```typescript
export type AttachmentFile = { name: string; mimeType: string; buffer: Buffer };
```

`app/api/AttachmentController.ts`

```typescript
import type { APIResponse } from "@playwright/test";
import type { AttachmentFile } from "./AttachmentController.types";
import { BaseController, type RequestOptions } from "./BaseController";

export class AttachmentController extends BaseController {
    /** Returns the file's ID. Keep it: no endpoint lists files. */
    async uploadAttachment(
        courseId: string,
        file: AttachmentFile,
    ): Promise<string> {
        const response = await this.uploadAttachmentRequest(courseId, { file });
        await this.checkStatus(response, 201);
        const { id } = (await response.json()) as { id: string };
        return id;
    }

    // Multipart, not JSON: Playwright sets the Content-Type with its boundary
    async uploadAttachmentRequest(
        courseId: string,
        fields: Record<string, AttachmentFile | string>,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `/api/courses/${courseId}/attachments`,
            { multipart: fields },
            options,
        );
    }
}
```

## Barrel

`app/api/index.ts`

```typescript
export { BaseController, type RequestOptions } from "./BaseController";
export { AttachmentController } from "./AttachmentController";
export type * from "./AttachmentController.types";
export type * from "./ChapterController.types";
export { CourseController } from "./CourseController";
export type * from "./CourseController.types";
export { UserController } from "./UserController";
export type * from "./UserController.types";
```

## Fixtures

`tests/fixtures/api.ts`

```typescript
import { request, type APIRequestContext } from "@playwright/test";
import { CourseController, UserController, type Credentials } from "@api";
import { env } from "@config";
import { seededUsers } from "@data";
import { getSession } from "@utils";
import { test as base, type RegisteredStudent } from "./auth";

/** The only place where controllers are constructed for tests. */
const createControllers = (context: APIRequestContext) => ({
    users: new UserController(context),
    courses: new CourseController(context),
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
```

It extends `auth.ts`, which exports the type `RegisteredStudent`. `tests/fixtures/index.ts` adds `apiTest` to
`mergeTests` (see the `playwright-fixtures` skill).

## Test data

`tests/data/users.ts`

```typescript
import type { Credentials, SignUpData } from "@api";
import { env } from "@config";

export const seededUsers = {
    admin: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD },
    student: { email: env.STUDENT_EMAIL, password: env.STUDENT_PASSWORD },
} satisfies Record<string, Credentials>;

/** Unique credentials that nobody has registered. */
export const createStudentCredentials = (
    overrides: Partial<SignUpData> = {},
): SignUpData => {
    const id = crypto.randomUUID();
    return {
        name: `student-${id}`,
        email: `student-${id}@example.test`,
        password: "Temp1234!",
        ...overrides,
    };
};
```

`tests/data/messages.ts`

```typescript
/** The app's Ukrainian messages. Add one when a spec needs it. */
export const messages = {
    // Accounts
    invalidCredentials: "Неправильний email або пароль",
    invalidEmail: "Вкажіть коректний email",
    invalidName: "Вкажіть ім’я",
    emailTaken: "Цей email уже зареєстровано",
    tooManyAttempts: "Забагато спроб. Повторіть через 15 хвилин",

    // API
    signInRequired: "Увійдіть до облікового запису",
    adminRightsRequired: "Потрібні права адміністратора",
    invalidOrigin: "Неприпустиме джерело запиту",
    invalidJson: "Некоректний JSON",

    // Courses
    courseNotFound: "Курс не знайдено",
    confirmDeleteCourse: "Видалити курс і всі його дані?",
};
```

`tests/data/courses.ts`

```typescript
import type { CourseData } from "@api";

/** A published course with a unique title. All fields are set, so it can also be used for updates. */
export const createCourseData = (
    overrides: Partial<CourseData> = {},
): Required<CourseData> => ({
    title: `QA Course ${crypto.randomUUID()}`,
    description: "Created by an automated test",
    category: "",
    published: true,
    ...overrides,
});
```

`tests/data/index.ts`

```typescript
export { createCourseData } from "./courses";
export { messages } from "./messages";
export { createStudentCredentials, seededUsers } from "./users";
```

## Use in specs

An API spec: raw responses, with the status and message checked in the test.

`tests/api/courses/create-course.spec.ts`

```typescript
import { createCourseData, messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Creating a course", () => {
    test(
        "[API-0501] Admin creates a published course",
        { tag: ["@api", "@courses"] },
        async ({ adminApi, guestApi, cleanup }) => {
            const course = createCourseData();

            const courseId = await test.step("Create the course", async () => {
                const response =
                    await adminApi.courses.createCourseRequest(course);
                expect(response.status()).toBe(201);

                const { id } = (await response.json()) as { id: string };
                cleanup.addCourse(id);
                return id;
            });

            await test.step("A guest can read it", async () => {
                const details = await guestApi.courses.getCourse(courseId);
                expect(details.course).toMatchObject({
                    title: course.title,
                    description: course.description,
                    published: 1,
                });
            });
        },
    );

    test(
        "[API-0502] Student can't create a course",
        { tag: ["@api", "@courses"] },
        async ({ studentApi }) => {
            await test.step("Create a course as a student", async () => {
                const response =
                    await studentApi.courses.createCourseRequest(
                        createCourseData(),
                    );
                expect(response.status()).toBe(403);
                expect(await response.json()).toEqual({
                    error: messages.adminRightsRequired,
                });
            });
        },
    );

    test(
        "[API-0503] Broken JSON is rejected",
        { tag: ["@api", "@courses"] },
        async ({ adminApi }) => {
            await test.step("Send broken JSON", async () => {
                const response =
                    await adminApi.courses.createCourseRequest("{bad");
                expect(response.status()).toBe(400);
                expect(await response.json()).toEqual({
                    error: messages.invalidJson,
                });
            });
        },
    );

    test(
        "[API-0504] Request without Origin is rejected",
        { tag: ["@api", "@courses"] },
        async ({ adminApi }) => {
            await test.step("Send the request without Origin", async () => {
                const response = await adminApi.courses.createCourseRequest(
                    createCourseData(),
                    { headers: { Origin: undefined } },
                );
                expect(response.status()).toBe(403);
                expect(await response.json()).toEqual({
                    error: messages.invalidOrigin,
                });
            });
        },
    );
});
```

A UI spec that prepares its courses through the API:

`tests/e2e/courses/catalog.spec.ts`

```typescript
import { createCourseData } from "@data";
import { expect, test } from "@fixtures";

test.describe("Course catalog", () => {
    test(
        "[E2E-0501] Catalog shows published courses only",
        { tag: ["@e2e", "@courses"] },
        async ({ adminApi, cleanup, coursesPage }) => {
            const published = createCourseData();
            const draft = createCourseData({ published: false });

            await test.step("Create a published and a draft course", async () => {
                cleanup.addCourse(
                    await adminApi.courses.createCourse(published),
                );
                cleanup.addCourse(await adminApi.courses.createCourse(draft));
            });

            await test.step("Open the catalog", async () => {
                await coursesPage.open();
                await expect(
                    coursesPage.courseCard(published.title).locators.root,
                ).toBeVisible();
                await expect(
                    coursesPage.courseCard(draft.title).locators.root,
                ).toBeHidden();
            });
        },
    );
});
```
