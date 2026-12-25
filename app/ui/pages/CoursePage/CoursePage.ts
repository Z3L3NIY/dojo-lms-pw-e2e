import { BasePage } from "../BasePage";
import { CoursePageLocators } from "./CoursePageLocators";

export class CoursePage extends BasePage {
    readonly url = "/courses";

    readonly locators: CoursePageLocators = new CoursePageLocators(this.page);

    async openById(courseId: string): Promise<void> {
        await this.page.goto(`${this.url}/${courseId}`);
    }

    async enrol(): Promise<void> {
        await this.locators.enrolButton.click();
    }
}
