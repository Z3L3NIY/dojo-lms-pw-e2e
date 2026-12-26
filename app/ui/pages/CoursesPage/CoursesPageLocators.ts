import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CoursesPageLocators extends BasePageLocators {
    readonly heading: Locator = this.page.getByRole("heading", {
        name: "Курси",
        level: 1,
    });
    readonly categorySelect: Locator = this.page
        .getByRole("main")
        .getByRole("combobox", { name: "Категорія" });

    // One card = one CatalogCourseCard, built by the page's catalogCard(title)
    readonly courseCards: Locator = this.page
        .getByRole("main")
        .getByRole("article");
}
