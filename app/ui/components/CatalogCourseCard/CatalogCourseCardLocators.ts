import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CatalogCourseCardLocators extends BaseComponentLocators {
    readonly title: Locator = this.root.getByRole("heading", { level: 2 });
    // CSS: the badge has no role, and its text is what tests check
    readonly category: Locator = this.root.locator(
        ":scope > div:first-child > span",
    );
    readonly titleLink: Locator = this.title.getByRole("link");
    readonly description: Locator = this.root.getByRole("paragraph");
    readonly openLink: Locator = this.root.getByRole("link", {
        name: "Відкрити →",
    });
    readonly chapterCount: Locator = this.root.getByText(/^Розділів:/);
}
