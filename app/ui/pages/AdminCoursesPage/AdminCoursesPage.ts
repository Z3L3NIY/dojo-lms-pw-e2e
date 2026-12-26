import { expect, type Response } from "@playwright/test";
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
    async createCourse(title: string, published: boolean): Promise<string> {
        const responsePromise = this.page.waitForResponse(isCreateCourse);
        await this.newCourseForm.create(title, published);
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(201);
        const { id } = (await response.json()) as { id: string };
        return id;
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
