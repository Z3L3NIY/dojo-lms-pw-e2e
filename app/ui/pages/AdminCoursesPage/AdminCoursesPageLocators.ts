import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class AdminCoursesPageLocators extends BasePageLocators {
    readonly heading: Locator = this.page.getByRole("heading", {
        name: "Керування курсами",
        level: 1,
    });
    readonly listHeading: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { level: 2, name: "Усі курси" });
    // One item = one AdminCourseItem, built by the page's courseItem(title)
    readonly courseItems: Locator = this.page
        .getByRole("main")
        .getByRole("listitem");
}
