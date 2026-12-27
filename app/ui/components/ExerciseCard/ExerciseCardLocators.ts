import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class ExerciseCardLocators extends BaseComponentLocators {
    readonly passedMark: Locator = this.root.getByText("✓ Виконано", {
        exact: true,
    });
    readonly status: Locator = this.root.getByRole("status");
    readonly errorMessage: Locator = this.root.getByRole("alert");
    // The card's only button. No name: it reads `Перевіряємо…` while the attempt runs
    readonly submitButton: Locator = this.root.getByRole("button");

    // Elements that raw HTML in the prompt would create: CSS, because they have no common role
    readonly rawHtmlElements: Locator = this.root.locator("script, img, b");

    // Quiz
    readonly answerGroup: Locator = this.root.getByRole("group", {
        name: "Оберіть відповідь",
    });
    readonly options: Locator = this.answerGroup.getByRole("radio");
    readonly checkedOptions: Locator = this.answerGroup.getByRole("radio", {
        checked: true,
    });

    // JavaScript
    readonly codeInput: Locator = this.root.getByRole("textbox", {
        name: "JavaScript",
    });
}
