import { expect } from "@playwright/test";
import type { CourseData } from "@api";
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

    /** Changes the given fields in the settings form and saves it. */
    async saveSettings(
        courseId: string,
        changes: Partial<CourseData>,
    ): Promise<void> {
        const responsePromise = this.page.waitForResponse(
            (response) =>
                response.request().method() === "PATCH" &&
                new URL(response.url()).pathname === `/api/courses/${courseId}`,
        );
        await this.settingsForm.fill(changes);
        await this.settingsForm.save();
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(200);
    }

    /** Accepts the browser's native confirm. */
    async deleteCourse(courseId: string): Promise<void> {
        const responsePromise = this.page.waitForResponse(
            (response) =>
                response.request().method() === "DELETE" &&
                new URL(response.url()).pathname === `/api/courses/${courseId}`,
        );
        this.page.once("dialog", (dialog) => dialog.accept());
        await this.locators.deleteCourseButton.click();
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(200);
    }

    /** Also returns the confirm's text, for tests that check it. */
    async deleteCourseAndGetConfirmText(courseId: string): Promise<string> {
        const dialogPromise = this.page.waitForEvent("dialog");
        await this.deleteCourse(courseId);
        const dialog = await dialogPromise;
        return dialog.message();
    }

    /** Dismisses the confirm of `Видалити курс` and returns its text. */
    async cancelDeleteCourseAndGetConfirmText(): Promise<string> {
        const dialogPromise = this.page.waitForEvent("dialog");
        this.page.once("dialog", (dialog) => dialog.dismiss());
        await this.locators.deleteCourseButton.click();
        const dialog = await dialogPromise;
        return dialog.message();
    }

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
