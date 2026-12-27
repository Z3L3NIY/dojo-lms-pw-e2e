import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CourseFormLocators extends BaseComponentLocators {
    readonly titleInput: Locator = this.root.getByRole("textbox", {
        name: "Назва курсу",
    });
    readonly descriptionInput: Locator = this.root.getByRole("textbox", {
        name: "Опис курсу (Markdown)",
    });
    readonly categoryInput: Locator = this.root.getByRole("textbox", {
        name: "Категорія",
    });
    readonly publishedCheckbox: Locator = this.root.getByRole("checkbox", {
        name: "Опубліковано",
    });
    // The new course's form only
    readonly createButton: Locator = this.root.getByRole("button", {
        name: "Створити курс",
    });
    // A course's settings only
    readonly saveButton: Locator = this.root.getByRole("button", {
        name: "Зберегти курс",
    });
    readonly savedStatus: Locator = this.root.getByRole("status");
    readonly errorMessage: Locator = this.root.getByRole("alert");

    // The form's only button. No name: it reads `Зачекайте…` while the request runs
    readonly submitButton: Locator = this.root.getByRole("button");
}
