import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CourseFormLocators extends BaseComponentLocators {
    readonly titleInput: Locator = this.root.getByRole("textbox", {
        name: "Назва курсу",
    });
    readonly publishedCheckbox: Locator = this.root.getByRole("checkbox", {
        name: "Опубліковано",
    });
    // The new course's form only
    readonly createButton: Locator = this.root.getByRole("button", {
        name: "Створити курс",
    });
}
