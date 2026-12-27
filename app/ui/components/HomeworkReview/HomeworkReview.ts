import { expect, type Locator, type Response } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { HomeworkReviewLocators } from "./HomeworkReviewLocators";

const reviewPath = /^\/api\/courses\/[^/]+\/reviews\/[^/]+$/;

const isReview = (response: Response): boolean =>
    response.request().method() === "PATCH" &&
    reviewPath.test(new URL(response.url()).pathname);

/** One submission in the admin's `Домашні роботи`, collapsed until opened. */
export class HomeworkReview extends BaseComponent {
    readonly locators: HomeworkReviewLocators = new HomeworkReviewLocators(
        this.root,
    );

    /** The student's e-mail or answer, by its whole text. */
    text(text: string): Locator {
        return this.root.getByText(text, { exact: true });
    }

    async expand(): Promise<void> {
        await this.locators.summary.click();
    }

    async chooseDecision(decision: string): Promise<void> {
        await this.locators.decisionSelect.selectOption({ label: decision });
    }

    async enterComment(comment: string): Promise<void> {
        await this.locators.commentInput.fill(comment);
    }

    /** Waits until the server has saved the review. */
    async save(): Promise<void> {
        const responsePromise = this.page.waitForResponse(isReview);
        await this.locators.saveButton.click();
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(200);
    }

    /** Only clicks, for a review that may get no response. */
    async clickSave(): Promise<void> {
        await this.locators.saveButton.click();
    }
}
