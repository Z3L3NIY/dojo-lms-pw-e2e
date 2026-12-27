import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class AdminChapterPageLocators extends BasePageLocators {
    // The chapter's title
    readonly heading: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { level: 1 });
    // CSS: the block is a section without an accessible name
    readonly exercisesSection: Locator = this.page
        .getByRole("main")
        .locator("section.panel")
        .filter({
            has: this.page.getByRole("heading", {
                level: 2,
                name: /^Вправи \(/,
            }),
        });
    // The collapsed editors and `Нова вправа`, in the page's order. CSS: a summary has no role
    readonly exerciseSummaries: Locator =
        this.exercisesSection.locator("summary");
    readonly deleteChapterButton: Locator = this.page
        .getByRole("main")
        .getByRole("button", { name: "Видалити розділ" });

    // Why the chapter couldn't be deleted
    readonly deleteChapterError: Locator = this.page
        .getByRole("main")
        // CSS: the block is a section without an accessible name
        .locator("section.panel")
        .filter({
            has: this.page.getByRole("heading", {
                level: 2,
                name: "Видалення розділу",
            }),
        })
        .getByRole("alert");
}
