import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class AdminCoursePageLocators extends BasePageLocators {
    // The course's title
    readonly heading: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { level: 1 });
    readonly newChapterSummary: Locator = this.page
        .getByRole("main")
        .getByText("Новий розділ", { exact: true });
    // CSS: the block is a section without an accessible name
    readonly homeworkSection: Locator = this.page
        .getByRole("main")
        .locator("section.panel")
        .filter({
            has: this.page.getByRole("heading", {
                level: 2,
                name: "Домашні роботи",
            }),
        });
    readonly noHomeworkMessage: Locator = this.homeworkSection.getByText(
        "Робіт на перевірку поки немає.",
        { exact: true },
    );
    readonly participantsHeading: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { level: 2, name: /^Учасники/ });
}
