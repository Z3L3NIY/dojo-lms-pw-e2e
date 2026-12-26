import { BasePage } from "../BasePage";
import { AdminCoursePageLocators } from "./AdminCoursePageLocators";

export class AdminCoursePage extends BasePage {
    readonly url = "/admin/courses";

    readonly locators: AdminCoursePageLocators = new AdminCoursePageLocators(
        this.page,
    );

    async openById(courseId: string): Promise<void> {
        await this.page.goto(`${this.url}/${courseId}`);
    }
}
