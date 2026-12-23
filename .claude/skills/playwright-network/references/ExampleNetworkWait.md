# Example — an action that returns an ID

Checked on 2026-12-23 against the running app (commit `40ea40e`), with type check. When the real files exist, they are
the reference and this file keeps only the spec.

## Page object

Two methods: `createCourse` must succeed and returns the ID; `attemptCreateCourse` only fills in and submits, for input
that the app rejects. The classes don't exist yet: create them with the `page-object-creator` skill.

`app/ui/pages/AdminCoursesPage/AdminCoursesPage.ts`

```typescript
import { expect, type Response } from "@playwright/test";
import type { CourseData } from "../../../api";
import { CourseForm } from "../../components";
import { BasePage } from "../BasePage";

const isCreateCourse = (response: Response): boolean =>
    new URL(response.url()).pathname === "/api/courses" &&
    response.request().method() === "POST";

export class AdminCoursesPage extends BasePage {
    readonly url = "/admin/courses";

    readonly courseForm: CourseForm = new CourseForm(this.page);

    /** Creates a course and returns its ID. */
    async createCourse(course: CourseData): Promise<string> {
        const responsePromise = this.page.waitForResponse(isCreateCourse);
        await this.attemptCreateCourse(course);
        const response = await responsePromise;

        expect(response.status(), await response.text()).toBe(201);
        const { id } = (await response.json()) as { id: string };
        return id;
    }

    /** Only fills in and submits the form, for input that the app rejects. */
    async attemptCreateCourse(course: CourseData): Promise<void> {
        await this.courseForm.fill(course);
        await this.courseForm.locators.createButton.click();
    }
}
```

The wait is in the page, not in `CourseForm`, because the same form also edits courses, with a different request.

## Spec with cleanup

`tests/e2e/courses/create-course.spec.ts`

```typescript
import { createCourseData, seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("Creating a course", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-NNNN] Admin creates a course",
        { tag: ["@e2e", "@courses"] },
        async ({ page, adminCoursesPage, adminCoursePage, cleanup }) => {
            const course = createCourseData();

            const courseId = await test.step("Create a course", async () => {
                await adminCoursesPage.open();
                const id = await adminCoursesPage.createCourse(course);
                cleanup.addCourse(id); // right after creation, before any check that can fail
                return id;
            });

            await test.step("The course's admin page opens", async () => {
                await expect(page).toHaveURL(`/admin/courses/${courseId}`);
                await expect(adminCoursePage.locators.heading).toHaveText(
                    course.title,
                );
            });
        },
    );
});
```

`cleanup` deletes the course after the test, even a failed one (`playwright-fixtures` skill). Chapters, exercises and
files are deleted with their course, so they need no ID and no wait for cleanup.

## Sign-up

**`SignUpPage.signUp` is the same**, but the body is `{ user }`, and the path is `/api/auth/sign-up`:

```typescript
/** Signs up a new student and returns the user's ID. */
async signUp(student: SignUpData): Promise<string> {
    const responsePromise = this.page.waitForResponse(isSignUp);
    await this.attemptSignUp(student);
    const response = await responsePromise;

    expect(response.status(), await response.text()).toBe(201);
    const { user } = (await response.json()) as { user: User };
    return user.id;
}
```
