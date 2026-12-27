import { expect, type Response } from "@playwright/test";
import {
    acceptConfirm,
    acceptConfirmOnly,
    dismissConfirmAndGetText,
} from "@utils";
import { BaseComponent } from "../BaseComponent";
import type { ExerciseFields } from "./ExerciseEditor.types";
import { ExerciseEditorLocators } from "./ExerciseEditorLocators";

const exercisePath =
    /^\/api\/courses\/[^/]+\/chapters\/[^/]+\/exercises\/[^/]+$/;

const isExerciseDeletion = (response: Response): boolean =>
    response.request().method() === "DELETE" &&
    exercisePath.test(new URL(response.url()).pathname);

/** The collapsed block of the admin's chapter page with one exercise's form: `Нова вправа` or an existing one. */
export class ExerciseEditor extends BaseComponent {
    readonly locators: ExerciseEditorLocators = new ExerciseEditorLocators(
        this.root,
    );

    async expand(): Promise<void> {
        await this.locators.summary.click();
    }

    /** Fills the fields that are given, empty strings too. The others stay as they are. */
    async fill({
        title,
        type,
        prompt,
        options,
        answer,
        starter,
        tests,
    }: Partial<ExerciseFields>): Promise<void> {
        if (type !== undefined) {
            await this.locators.typeSelect.selectOption({ label: type });
        }
        const texts = [
            [this.locators.titleInput, title],
            [this.locators.promptInput, prompt],
            [this.locators.optionsInput, options],
            [this.locators.answerInput, answer],
            [this.locators.starterInput, starter],
            [this.locators.testsInput, tests],
        ] as const;
        for (const [input, value] of texts) {
            if (value !== undefined) await input.fill(value);
        }
    }

    /** Submits `Нова вправа`. */
    async add(): Promise<void> {
        await this.locators.addButton.click();
    }

    /** Submits an existing exercise as it is filled. */
    async save(): Promise<void> {
        await this.locators.saveButton.click();
    }

    /** Accepts the browser's native confirm and returns its text. */
    async deleteAndGetConfirmText(): Promise<string> {
        const { confirmText, response } = await acceptConfirm(
            this.locators.deleteButton,
            isExerciseDeletion,
        );
        expect(response.status(), await response.text()).toBe(200);
        return confirmText;
    }

    /** Dismisses the confirm of `Видалити вправу` and returns its text. */
    async cancelDeleteAndGetConfirmText(): Promise<string> {
        return dismissConfirmAndGetText(this.locators.deleteButton);
    }

    /** Accepts the confirm of `Видалити вправу` without waiting for a response, which may never come. */
    async attemptDelete(): Promise<void> {
        await acceptConfirmOnly(this.locators.deleteButton);
    }
}
