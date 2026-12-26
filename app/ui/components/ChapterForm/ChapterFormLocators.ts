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
}
