import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class AdminChapterPageLocators extends BasePageLocators {
    // The chapter's title
    readonly heading: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { level: 1 });
}
