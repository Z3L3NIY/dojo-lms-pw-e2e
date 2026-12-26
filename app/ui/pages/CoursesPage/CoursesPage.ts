import type { Locator } from "@playwright/test";
import { CatalogCourseCard } from "@components";
import { BasePage } from "../BasePage";
import { CoursesPageLocators } from "./CoursesPageLocators";

export class CoursesPage extends BasePage {
    readonly url = "/courses";

    readonly locators: CoursesPageLocators = new CoursesPageLocators(this.page);

    /** The catalog as the search form would show it. */
    async openWithSearch(query: string): Promise<void> {
        await this.page.goto(`${this.url}?q=${encodeURIComponent(query)}`);
    }

    catalogCard(title: string): CatalogCourseCard {
        return new CatalogCourseCard(
            this.locators.courseCards.filter({
                has: this.page.getByRole("heading", {
                    name: title,
                    level: 2,
                    exact: true,
                }),
            }),
        );
    }

    /** An option of the category filter. */
    categoryOption(category: string): Locator {
        return this.locators.categorySelect.getByRole("option", {
            name: category,
            exact: true,
        });
    }
}
