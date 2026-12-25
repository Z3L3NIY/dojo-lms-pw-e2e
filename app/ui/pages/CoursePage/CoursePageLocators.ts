import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CoursePageLocators extends BasePageLocators {
    readonly enrolButton: Locator = this.page
        .getByRole("main")
        .getByRole("button", { name: "Записатися на курс" });
    readonly errorMessage: Locator = this.page
        .getByRole("main")
        .getByRole("alert");
}
