import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class ChapterFormLocators extends BaseComponentLocators {
    // By label: `getByRole` finds no fields inside the collapsed `Новий розділ`
    readonly titleInput: Locator = this.root.getByLabel("Назва розділу");
    readonly publishedCheckbox: Locator = this.root.getByLabel("Опубліковано");
    // The new chapter's form only
    readonly createButton: Locator = this.root.getByRole("button", {
        name: "Створити розділ",
    });
    // A chapter's content only. By role: a textarea's text counts as its label's text
    readonly notesInput: Locator = this.root.getByRole("textbox", {
        name: "Конспект (Markdown)",
        exact: true,
    });
    readonly videoInput: Locator = this.root.getByRole("textbox", {
        name: "Посилання на відео",
        exact: true,
    });
    readonly homeworkInput: Locator = this.root.getByRole("textbox", {
        name: "Домашнє завдання (Markdown)",
        exact: true,
    });
    readonly saveButton: Locator = this.root.getByRole("button", {
        name: "Зберегти розділ",
    });
    readonly savedStatus: Locator = this.root.getByRole("status");
    readonly errorMessage: Locator = this.root.getByRole("alert");
}
