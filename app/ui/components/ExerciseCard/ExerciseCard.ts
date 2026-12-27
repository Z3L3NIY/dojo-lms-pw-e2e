import { expect, type Locator, type Response } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { ExerciseCardLocators } from "./ExerciseCardLocators";

const attemptPath =
    /^\/api\/courses\/[^/]+\/chapters\/[^/]+\/exercises\/[^/]+\/attempt$/;

const isAttempt = (response: Response): boolean =>
    response.request().method() === "POST" &&
    attemptPath.test(new URL(response.url()).pathname);

/** One exercise of a lesson, a quiz or a JavaScript exercise. */
export class ExerciseCard extends BaseComponent {
    readonly locators: ExerciseCardLocators = new ExerciseCardLocators(
        this.root,
    );

    option(name: string): Locator {
        return this.locators.answerGroup.getByRole("radio", {
            name,
            exact: true,
        });
    }

    async chooseOption(name: string): Promise<void> {
        await this.option(name).check();
    }

    /** Sends the chosen quiz answer and waits until the server has saved it. */
    async checkAnswer(): Promise<void> {
        await this.submitAndWaitForAttempt();
    }

    async enterCode(code: string): Promise<void> {
        await this.locators.codeInput.fill(code);
    }

    /** For code whose run ends in test results: waits until the server has saved them. */
    async runTests(): Promise<void> {
        await this.submitAndWaitForAttempt();
    }

    /** Only clicks: code whose run ends in an error sends nothing to the server. */
    async clickRunTests(): Promise<void> {
        await this.locators.submitButton.click();
    }

    private async submitAndWaitForAttempt(): Promise<void> {
        const responsePromise = this.page.waitForResponse(isAttempt);
        await this.locators.submitButton.click();
        const response = await responsePromise;
        expect(response.status(), await response.text()).toBe(200);
    }

    /** Only clicks, for a quiz answer that may get no response. */
    async clickCheckAnswer(): Promise<void> {
        await this.locators.submitButton.click();
    }
}
