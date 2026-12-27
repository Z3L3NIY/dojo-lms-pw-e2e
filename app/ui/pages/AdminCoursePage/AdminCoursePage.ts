import { expect, type Locator } from "@playwright/test";
import type { AttachmentData, CourseData } from "@api";
import {
    ChapterForm,
    CourseForm,
    HomeworkReview,
    OrderList,
    ParticipantRow,
} from "@components";
import {
    acceptConfirm,
    acceptConfirmOnly,
    dismissConfirmAndGetText,
} from "@utils";
import { BasePage } from "../BasePage";
import { AdminCoursePageLocators } from "./AdminCoursePageLocators";

export class AdminCoursePage extends BasePage {
    readonly url = "/admin/courses";

    readonly locators: AdminCoursePageLocators = new AdminCoursePageLocators(
        this.page,
    );

    readonly settingsForm: CourseForm = new CourseForm(this.page);

    readonly newChapterForm: ChapterForm = new ChapterForm(this.page);

    readonly chapterList: OrderList = new OrderList(
        this.locators.chaptersSection.getByRole("list"),
    );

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

    /** Accepts the browser's native confirm and returns its text. */
    async deleteCourseAndGetConfirmText(courseId: string): Promise<string> {
        const { confirmText, response } = await acceptConfirm(
            this.locators.deleteCourseButton,
            (answer) =>
                answer.request().method() === "DELETE" &&
                new URL(answer.url()).pathname === `/api/courses/${courseId}`,
        );
        expect(response.status(), await response.text()).toBe(200);
        return confirmText;
    }

    /** Dismisses the confirm of `Видалити курс` and returns its text. */
    async cancelDeleteCourseAndGetConfirmText(): Promise<string> {
        return dismissConfirmAndGetText(this.locators.deleteCourseButton);
    }

    /** For a course with one file: dismisses the confirm of `Видалити файл` and returns its text. */
    async cancelDeleteFileAndGetConfirmText(): Promise<string> {
        return dismissConfirmAndGetText(this.locators.deleteFileButtons);
    }

    /** Accepts the confirm of the file's `Видалити файл` and returns its text. */
    async deleteFileAndGetConfirmText(
        courseId: string,
        name: string,
    ): Promise<string> {
        const { confirmText, response } = await acceptConfirm(
            this.locators.fileItems
                .filter({
                    has: this.page.getByRole("link", { name, exact: true }),
                })
                .getByRole("button", { name: "Видалити файл" }),
            (answer) =>
                answer.request().method() === "DELETE" &&
                new URL(answer.url()).pathname.startsWith(
                    `/api/courses/${courseId}/attachments/`,
                ),
        );
        expect(response.status(), await response.text()).toBe(200);
        return confirmText;
    }

    /** For a course with one participant: dismisses the confirm of `Відкликати доступ` and returns its text. */
    async cancelRevokeAccessAndGetConfirmText(): Promise<string> {
        return dismissConfirmAndGetText(this.locators.revokeAccessButtons);
    }

    /** The download link of a course file. */
    fileLink(name: string): Locator {
        return this.locators.materialsSection.getByRole("link", {
            name,
            exact: true,
        });
    }

    /**
     * Chooses the file and clicks `Додати файл`. It doesn't wait: the form rejects some files without sending them.
     */
    async addFile(file: AttachmentData): Promise<void> {
        await this.chooseFile(file);
        await this.clickAddFile();
    }

    /** `Учасники (<count>)`. */
    participantsCount(count: number): Locator {
        return this.locators.participantsHeading.and(
            this.page.getByRole("heading", {
                name: `Учасники (${count})`,
                exact: true,
            }),
        );
    }

    participantRow(email: string): ParticipantRow {
        return new ParticipantRow(
            this.locators.participantItems.filter({
                has: this.page.getByText(email, { exact: true }),
            }),
        );
    }

    /** Adds a registered user by e-mail and waits until the server has saved it. */
    async addStudent(courseId: string, email: string): Promise<void> {
        const responsePromise = this.page.waitForResponse(
            (response) =>
                response.request().method() === "POST" &&
                new URL(response.url()).pathname ===
                    `/api/courses/${courseId}/students`,
        );
        await this.attemptAddStudent(email);
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(200);
    }

    /** Only fills and submits, for an e-mail that the app rejects. */
    async attemptAddStudent(email: string): Promise<void> {
        await this.enterStudentEmail(email);
        await this.clickAddStudent();
    }

    /** Accepts the confirm of the participant's `Відкликати доступ` and returns its text. */
    async revokeAccessAndGetConfirmText(
        courseId: string,
        email: string,
    ): Promise<string> {
        const { confirmText, response } = await acceptConfirm(
            this.participantRow(email).locators.revokeAccessButton,
            (answer) =>
                answer.request().method() === "DELETE" &&
                new URL(answer.url()).pathname ===
                    `/api/courses/${courseId}/students`,
        );
        expect(response.status(), await response.text()).toBe(200);
        return confirmText;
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

    /** Only fills: nothing is sent. */
    async enterStudentEmail(email: string): Promise<void> {
        await this.locators.studentEmailInput.fill(email);
    }

    /** Only clicks `Додати учасника`. */
    async clickAddStudent(): Promise<void> {
        await this.locators.addStudentButton.click();
    }

    /** Only chooses the file: nothing is sent. */
    async chooseFile(file: AttachmentData): Promise<void> {
        await this.locators.fileInput.setInputFiles(file);
    }

    /** Only clicks `Додати файл`. */
    async clickAddFile(): Promise<void> {
        await this.locators.addFileButton.click();
    }

    // The three below accept the confirm without waiting for a response, which may never come

    async attemptDeleteCourse(): Promise<void> {
        await acceptConfirmOnly(this.locators.deleteCourseButton);
    }

    /** For a course with one file. */
    async attemptDeleteFile(): Promise<void> {
        await acceptConfirmOnly(this.locators.deleteFileButtons);
    }

    /** For a course with one participant. */
    async attemptRevokeAccess(): Promise<void> {
        await acceptConfirmOnly(this.locators.revokeAccessButtons);
    }
}
