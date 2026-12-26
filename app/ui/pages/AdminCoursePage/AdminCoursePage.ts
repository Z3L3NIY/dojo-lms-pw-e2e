import { HomeworkReview } from "@components";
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

    /** A student has one submission per chapter. */
    homeworkReview(studentName: string, chapterTitle: string): HomeworkReview {
        return new HomeworkReview(
            this.locators.homeworkSection.getByRole("group").filter({
                has: this.page.getByText(`${studentName} · ${chapterTitle} ·`),
            }),
        );
    }
}
