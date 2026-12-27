import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class OrderListLocators extends BaseComponentLocators {
    readonly items: Locator = this.root.getByRole("listitem");
    // `<number>. <title>`. CSS: the element has no role, and the item's text may also hold `Збережено`
    readonly titles: Locator = this.root.locator("li > span");
    // Chapters only: an exercise's title isn't a link
    readonly links: Locator = this.root.getByRole("link");

    // Why an item couldn't be moved
    readonly errorMessage: Locator = this.root.getByRole("alert");
}
