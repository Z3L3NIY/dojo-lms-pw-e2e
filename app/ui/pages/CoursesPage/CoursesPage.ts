import type { Locator } from "@playwright/test";
import { CatalogCourseCard } from "@components";
import { BasePage } from "../BasePage";
import { CoursesPageLocators } from "./CoursesPageLocators";

export class CoursesPage extends BasePage {
    readonly url = "/courses";

    readonly locators: CoursesPageLocators = new CoursesPageLocators(this.page);

    /** The catalog as the search form would show it. */
    async openWithSearch(query: string): Promise<void> {
        await this.openWithFilters({ q: query });
    }

    /** The catalog with the filters in the URL. A list repeats the parameter, in its order. */
    async openWithFilters(filters: {
        q?: string | string[];
        category?: string | string[];
    }): Promise<void> {
        const params = new URLSearchParams(
            Object.entries(filters).flatMap(([name, values]) =>
                [values].flat().map((value) => [name, value]),
            ),
        );
        await this.page.goto(`${this.url}?${params}`);
    }

    async fillSearch(text: string): Promise<void> {
        await this.locators.searchInput.fill(text);
    }

    async selectCategory(category: string): Promise<void> {
        await this.locators.categorySelect.selectOption(category);
    }

    /** The option that applies no category. */
    async selectAllCategories(): Promise<void> {
        await this.locators.categorySelect.selectOption("");
    }

    /** Clicks the search button and waits for the page that the form loads. */
    async submitFilters(): Promise<void> {
        // The new URL may equal the old one, and so may the list: only the load tells them apart
        const loaded = this.page.waitForEvent("load");
        await this.locators.findButton.click();
        await loaded;
    }

    async resetFilters(): Promise<void> {
        await this.locators.resetLink.click();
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

    /** Opens `/`, which has no page of its own and redirects here. */
    async openSiteRoot(): Promise<void> {
        await this.page.goto("/");
    }
}
