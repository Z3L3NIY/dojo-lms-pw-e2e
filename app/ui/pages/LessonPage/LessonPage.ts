import { expect, type Locator, type Response } from "@playwright/test";
import { ExerciseCard } from "@components";
import { BasePage } from "../BasePage";
import { LessonPageLocators } from "./LessonPageLocators";

const homeworkPath = /^\/api\/courses\/[^/]+\/chapters\/[^/]+\/homework$/;

const isHomeworkSubmission = (response: Response): boolean =>
    response.request().method() === "POST" &&
    homeworkPath.test(new URL(response.url()).pathname);

const progressPath = /^\/api\/courses\/[^/]+\/chapters\/[^/]+\/progress$/;

const isProgressChange = (response: Response): boolean =>
    response.request().method() === "POST" &&
    progressPath.test(new URL(response.url()).pathname);

export class LessonPage extends BasePage {
    readonly url = "/learn";

    readonly locators: LessonPageLocators = new LessonPageLocators(this.page);

    async openById(courseId: string, chapterId: string): Promise<void> {
        await this.page.goto(`${this.url}/${courseId}/${chapterId}`);
    }

    /** Undoes the read mark and waits until the server has saved it. */
    async undoReadMark(): Promise<void> {
        const responsePromise = this.page.waitForResponse(isProgressChange);
        await this.locators.undoReadButton.click();
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(200);
    }

    async goToNextChapter(): Promise<void> {
        await this.locators.nextChapterLink.click();
    }

    async goToPreviousChapter(): Promise<void> {
        await this.locators.previousChapterLink.click();
    }

    /** Any element with this text, to check that it isn't on the page. */
    pageText(text: string): Locator {
        return this.page.getByText(text);
    }

    async goToDashboard(): Promise<void> {
        await this.locators.dashboardLink.click();
    }

    /** The tab isn't kept after a reload. */
    async openExercisesTab(): Promise<void> {
        await this.locators.exercisesTab.click();
    }

    /** The tab isn't kept after a reload. */
    async openHomeworkTab(): Promise<void> {
        await this.locators.homeworkTab.click();
    }

    /** Sends the first answer and waits until the server has saved it. */
    async submitHomework(answer: string): Promise<void> {
        await this.saveHomework(() => this.attemptSubmitHomework(answer));
    }

    /** Only fills and submits, for an answer that the app rejects. */
    async attemptSubmitHomework(answer: string): Promise<void> {
        await this.locators.answerInput.fill(answer);
        await this.locators.submitHomeworkButton.click();
    }

    /** Replaces returned homework and waits until the server has saved it. */
    async resubmitHomework(answer: string): Promise<void> {
        await this.saveHomework(async () => {
            await this.locators.answerInput.fill(answer);
            await this.locators.resubmitHomeworkButton.click();
        });
    }

    /** The task, status, answer or comment in the homework tab, by its whole text. */
    homeworkText(text: string): Locator {
        return this.locators.homeworkPanel.getByText(text, { exact: true });
    }

    exerciseCard(title: string): ExerciseCard {
        return new ExerciseCard(
            this.locators.exercisesPanel.getByRole("article").filter({
                has: this.page.getByRole("heading", {
                    level: 3,
                    name: title,
                    exact: true,
                }),
            }),
        );
    }

    noteText(text: string): Locator {
        return this.locators.notesPanel.getByText(text, { exact: true });
    }

    chapterHeading(title: string): Locator {
        return this.locators.heading.and(
            this.page.getByRole("heading", { name: title, exact: true }),
        );
    }

    private async saveHomework(submit: () => Promise<void>): Promise<void> {
        const responsePromise = this.page.waitForResponse(isHomeworkSubmission);
        await submit();
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(200);
    }
}
