import { text } from "node:stream/consumers";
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

    /** Marks the chapter as read and waits until the server has saved it. */
    async markAsRead(): Promise<void> {
        await this.changeReadMark(this.locators.markAsReadButton);
    }

    /** Only clicks, for a mark that the app rejects. */
    async attemptMarkAsRead(): Promise<void> {
        await this.locators.markAsReadButton.click();
    }

    /** Undoes the read mark and waits until the server has saved it. */
    async undoReadMark(): Promise<void> {
        await this.changeReadMark(this.locators.undoReadButton);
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

    /** The link of the last chapter, to the dashboard. */
    async goToResults(): Promise<void> {
        await this.locators.resultsLink.click();
    }

    chapterLink(name: string): Locator {
        return this.locators.chapterNavigation.getByRole("link", {
            name,
            exact: true,
        });
    }

    /** By the link's name in the chapter list, such as `1. Вступ`. */
    async openChapterFromList(name: string): Promise<void> {
        await this.chapterLink(name).click();
    }

    /** The link of a course file, by the file's name. */
    courseFileLink(name: string): Locator {
        return this.locators.chapterNavigation.getByRole("link", {
            name: `${name} ↓`,
            exact: true,
        });
    }

    /** Clicks the file's link and returns the name and the text of what the browser downloads. */
    async downloadFile(
        name: string,
    ): Promise<{ fileName: string; content: string }> {
        const downloadPromise = this.page.waitForEvent("download");
        await this.courseFileLink(name).click();
        const download = await downloadPromise;
        return {
            fileName: download.suggestedFilename(),
            content: await text(await download.createReadStream()),
        };
    }

    async openNotesTab(): Promise<void> {
        await this.locators.notesTab.click();
    }

    /** The tab isn't kept after a reload. */
    async openVideoTab(): Promise<void> {
        await this.locators.videoTab.click();
    }

    /** Moves the focus without opening the tab. */
    async focusTab(tab: Locator): Promise<void> {
        await tab.focus();
    }

    /** A key or a combination, such as `Shift+Tab`, sent to the focused element. */
    async pressKey(key: string): Promise<void> {
        await this.page.keyboard.press(key);
    }

    /** The tab panel that the tab's `aria-controls` points to, also a hidden one. */
    async controlledPanel(tab: Locator): Promise<Locator> {
        const id = await tab.getAttribute("aria-controls");
        // The attribute holds an ID: only CSS finds an element by it
        return this.page
            .locator(`[id="${id}"]`)
            .and(this.page.getByRole("tabpanel", { includeHidden: true }));
    }

    noteLink(name: string): Locator {
        return this.locators.notesPanel.getByRole("link", {
            name,
            exact: true,
        });
    }

    async followNoteLink(name: string): Promise<void> {
        await this.noteLink(name).click();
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

    /** Only fills: nothing is sent. */
    async enterAnswer(answer: string): Promise<void> {
        await this.locators.answerInput.fill(answer);
    }

    /** Only fills and submits, for an answer that the app rejects. */
    async attemptSubmitHomework(answer: string): Promise<void> {
        await this.enterAnswer(answer);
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

    private async changeReadMark(button: Locator): Promise<void> {
        const responsePromise = this.page.waitForResponse(isProgressChange);
        await button.click();
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(200);
    }

    private async saveHomework(submit: () => Promise<void>): Promise<void> {
        const responsePromise = this.page.waitForResponse(isHomeworkSubmission);
        await submit();
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(200);
    }
}
