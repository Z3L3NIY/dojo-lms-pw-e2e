import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
// Fields are found by role, so the block must be expanded: a textarea's text counts as its label's text.
export class ExerciseEditorLocators extends BaseComponentLocators {
    // CSS: a summary has no role
    readonly summary: Locator = this.root.locator("summary");
    readonly titleInput: Locator = this.root.getByRole("textbox", {
        name: "Назва вправи",
        exact: true,
    });
    readonly typeSelect: Locator = this.root.getByRole("combobox", {
        name: "Тип",
        exact: true,
    });
    readonly selectedType: Locator = this.typeSelect.getByRole("option", {
        selected: true,
    });
    readonly promptInput: Locator = this.root.getByRole("textbox", {
        name: "Умова",
        exact: true,
    });
    readonly optionsInput: Locator = this.root.getByRole("textbox", {
        name: "Варіанти тесту (JSON масив рядків)",
        exact: true,
    });
    readonly answerInput: Locator = this.root.getByRole("spinbutton", {
        name: "Правильна відповідь тесту (нумерація від 0)",
        exact: true,
    });
    readonly starterInput: Locator = this.root.getByRole("textbox", {
        name: "Стартовий JavaScript — функція solve",
        exact: true,
    });
    readonly testsInput: Locator = this.root.getByRole("textbox", {
        name: "Тести JavaScript (JSON)",
        exact: true,
    });
    // `Нова вправа` only
    readonly addButton: Locator = this.root.getByRole("button", {
        name: "Додати вправу",
    });
    // An existing exercise only
    readonly saveButton: Locator = this.root.getByRole("button", {
        name: "Зберегти вправу",
    });
    readonly deleteButton: Locator = this.root.getByRole("button", {
        name: "Видалити вправу",
    });
    readonly savedStatus: Locator = this.root.getByRole("status");
    readonly errorMessage: Locator = this.root.getByRole("alert");
}
