import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class NotFoundPageLocators extends BasePageLocators {
    readonly heading: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { level: 1 });
    readonly backToCoursesLink: Locator = this.page
        .getByRole("main")
        .getByRole("link", { name: "Повернутися до курсів →" });
}
