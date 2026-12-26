import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class AdminCoursesPageLocators extends BasePageLocators {
    readonly heading: Locator = this.page.getByRole("heading", {
        name: "Керування курсами",
        level: 1,
    });
}
