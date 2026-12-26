import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class LessonPageLocators extends BasePageLocators {
    // The chapter's title, picked by the page's chapterHeading(title)
    readonly heading: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { level: 1 });
    readonly notesPanel: Locator = this.page
        .getByRole("main")
        .getByRole("tabpanel", { name: "Конспект" });
}
