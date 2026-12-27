# Example — API controllers

Short templates. The real code is in `app/api/`, `tests/fixtures/api.ts` and `tests/data/`; if they differ, the real
code wins. Parts that don't exist there yet were checked on 2026-12-24 against the running app, with type check and lint.

Shared code, read it in the real files:

| File                        | Holds                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------- |
| `app/api/BaseController.ts` | `send` (default headers, body), `checkStatus`, `RequestOptions`                                |
| `app/api/UserController.ts` | a complete controller: sign-up, sign-in, delete                                                |
| `tests/fixtures/api.ts`     | `createControllers`, `adminApi`, `studentApi`, `guestApi`, `openApiAs`, `signUpAnotherStudent` |
| `tests/data/users.ts`       | `seededUsers`, `createStudentCredentials`                                                      |
| `tests/data/messages.ts`    | the app's messages; add the ones a spec needs, copied from `api.md`                            |

## A create and a read: types and both methods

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

/** Public view: published chapters only. */
export type CourseDetails = {
    course: Course;
    enrolled: boolean;
    chapters: Pick<Chapter, "id" | "title">[];
};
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
import type { CourseData, CourseDetails } from "./CourseController.types";

export class CourseController extends BaseController {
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

    /** Drafts answer 404, even to the admin. */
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
}
```

`app/api/index.ts` exports the controller and the types:

```typescript
export { CourseController } from "./CourseController";
export type * from "./CourseController.types";
export type * from "./ChapterController.types";
```

A new controller also gets its line in `createControllers` in `tests/fixtures/api.ts`:
`courses: new CourseController(context),`.

## Uploads

The only endpoint without a JSON body. The `…Request` method takes all form fields, so a test can leave out `file`.

`app/api/AttachmentController.types.ts`

```typescript
export type AttachmentData = { name: string; mimeType: string; buffer: Buffer };
```

`app/api/AttachmentController.ts`

```typescript
import type { APIResponse } from "@playwright/test";
import type { AttachmentData } from "./AttachmentController.types";
import { BaseController, type RequestOptions } from "./BaseController";

export class AttachmentController extends BaseController {
    /** Returns the file's ID. Keep it: no endpoint lists files. */
    async uploadAttachment(
        courseId: string,
        file: AttachmentData,
    ): Promise<string> {
        const response = await this.uploadAttachmentRequest(courseId, { file });
        await this.checkStatus(response, 201);
        const { id } = (await response.json()) as { id: string };
        return id;
    }

    // Multipart, not JSON: Playwright sets the Content-Type with its boundary
    async uploadAttachmentRequest(
        courseId: string,
        fields: Record<string, AttachmentData | string>,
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

## Test data

`tests/data/courses.ts`, exported from `tests/data/index.ts`:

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

## Use in specs

An API spec: raw responses, with the status and message checked in the test. Other invalid requests (broken JSON, no
`Origin`) look the same as the second test, with the arguments from "Bodies and headers" in `SKILL.md`.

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

`coursesPage.courseCard` returns a `CatalogCourseCard`; create both with the `page-object-creator` skill.
