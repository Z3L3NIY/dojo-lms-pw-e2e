import { expect } from "@playwright/test";
import { ChapterForm, CourseForm, HomeworkReview } from "@components";
import { BasePage } from "../BasePage";
import { AdminCoursePageLocators } from "./AdminCoursePageLocators";

export class AdminCoursePage extends BasePage {
    readonly url = "/admin/courses";

    readonly locators: AdminCoursePageLocators = new AdminCoursePageLocators(
        this.page,
    );

    readonly settingsForm: CourseForm = new CourseForm(this.page);

    readonly newChapterForm: ChapterForm = new ChapterForm(this.page);

    /** Expands `Новий розділ`. */
    async openNewChapter(): Promise<void> {
        await this.locators.newChapterSummary.click();
    }

    /** Creates a chapter in the expanded `Новий розділ` and returns its ID. */
    async createChapter(
        courseId: string,
        title: string,
        published: boolean,
    ): Promise<string> {
        const responsePromise = this.page.waitForResponse(
            (response) =>
                response.request().method() === "POST" &&
                new URL(response.url()).pathname ===
                    `/api/courses/${courseId}/chapters`,
        );
        await this.newChapterForm.create(title, published);
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(201);
        const { id } = (await response.json()) as { id: string };
        return id;
    }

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
