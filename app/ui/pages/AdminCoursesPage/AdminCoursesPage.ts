import { expect, type Locator, type Response } from "@playwright/test";
import type { CourseData } from "@api";
import { AdminCourseItem, CourseForm } from "@components";
import { BasePage } from "../BasePage";
import { AdminCoursesPageLocators } from "./AdminCoursesPageLocators";

const isCreateCourse = (response: Response): boolean =>
    response.request().method() === "POST" &&
    new URL(response.url()).pathname === "/api/courses";

export class AdminCoursesPage extends BasePage {
    readonly url = "/admin/courses";

    readonly locators: AdminCoursesPageLocators = new AdminCoursesPageLocators(
        this.page,
    );

    readonly newCourseForm: CourseForm = new CourseForm(this.page);

    /** Creates a course through the form and returns its ID. */
    async createCourse(course: CourseData): Promise<string> {
        return this.getCourseIdAfter(() => this.attemptCreateCourse(course));
    }

    /**
     * Submits input that the app should reject, and waits for the answer without checking it.
     * Returns the course's ID if the app created one anyway, so that it can be cleaned up.
     */
    async createCourseIfAccepted(
        course: CourseData,
    ): Promise<string | undefined> {
        const responsePromise = this.page.waitForResponse(isCreateCourse);
        await this.attemptCreateCourse(course);
        const response = await responsePromise;

        if (response.status() !== 201) return undefined;
        const { id } = (await response.json()) as { id: string };
        return id;
    }

    /** Only fills in and submits the form, for input that the app rejects. */
    async attemptCreateCourse(course: CourseData): Promise<void> {
        await this.newCourseForm.create(course);
    }

    /**
     * Calls `send`, which makes the filled form's request go out, such as a click or the release of a held request,
     * and returns the new course's ID.
     */
    async getCourseIdAfter(send: () => unknown): Promise<string> {
        const responsePromise = this.page.waitForResponse(isCreateCourse);
        await send();
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(201);
        const { id } = (await response.json()) as { id: string };
        return id;
    }

    /** The course's link to its admin page. */
    courseLink(title: string): Locator {
        return this.locators.courseItems.getByRole("link", {
            name: title,
            exact: true,
        });
    }

    async openCourse(title: string): Promise<void> {
        await this.courseLink(title).click();
    }

    courseItem(title: string): AdminCourseItem {
        return new AdminCourseItem(
            this.locators.courseItems.filter({
                has: this.page.getByRole("link", { name: title, exact: true }),
            }),
        );
    }

    /** Opens `/admin`, which has no page of its own and redirects here. */
    async openAdminRoot(): Promise<void> {
        await this.page.goto("/admin");
    }
}
