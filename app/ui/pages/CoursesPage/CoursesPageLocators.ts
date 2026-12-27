import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CoursesPageLocators extends BasePageLocators {
    readonly heading: Locator = this.page.getByRole("heading", {
        name: "Курси",
        level: 1,
    });
    readonly searchInput: Locator = this.page
        .getByRole("main")
        .getByRole("searchbox", { name: "Пошук" });
    readonly categorySelect: Locator = this.page
        .getByRole("main")
        .getByRole("combobox", { name: "Категорія" });
    readonly findButton: Locator = this.page
        .getByRole("main")
        .getByRole("button", { name: "Знайти" });
    readonly resetLink: Locator = this.page
        .getByRole("main")
        .getByRole("link", { name: "Скинути" });
    // Shown instead of the cards
    readonly emptyMessage: Locator = this.page
        .getByRole("main")
        .getByText(/^Курсів не знайдено/);

    // One card = one CatalogCourseCard, built by the page's catalogCard(title)
    readonly courseCards: Locator = this.page
        .getByRole("main")
        .getByRole("article");
}
