import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class HomeworkReviewLocators extends BaseComponentLocators {
    // `<name> · <chapter> · <status>`. CSS: a summary has no role
    readonly summary: Locator = this.root.locator("summary");
    readonly decisionSelect: Locator = this.root.getByRole("combobox", {
        name: "Рішення",
    });
    readonly decisionOptions: Locator = this.decisionSelect.getByRole("option");
    readonly selectedDecision: Locator = this.decisionSelect.getByRole(
        "option",
        { selected: true },
    );
    readonly commentInput: Locator = this.root.getByRole("textbox", {
        name: "Коментар",
    });
    readonly saveButton: Locator = this.root.getByRole("button", {
        name: "Зберегти перевірку",
    });
    readonly savedStatus: Locator = this.root.getByRole("status");

    readonly errorMessage: Locator = this.root.getByRole("alert");
}
