import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CatalogCourseCardLocators extends BaseComponentLocators {
    readonly title: Locator = this.root.getByRole("heading", { level: 2 });
    readonly chapterCount: Locator = this.root.getByText(/^Розділів:/);
}
