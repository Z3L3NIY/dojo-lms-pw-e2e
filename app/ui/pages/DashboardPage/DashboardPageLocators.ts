import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class DashboardPageLocators extends BasePageLocators {
    readonly heading: Locator = this.page.getByRole("heading", {
        name: "Моє навчання",
        level: 1,
    });
    readonly greeting: Locator = this.page.getByText(/^Вітаємо,/);

    // One card = one CourseCard, built by the page's courseCard(title)
    readonly courseCards: Locator = this.page
        .getByRole("main")
        .getByRole("article");

    // Empty state
    readonly emptyStateMessage: Locator = this.page.getByText(
        "Ви ще не записані на курси.",
    );
    readonly chooseCourseLink: Locator = this.page.getByRole("link", {
        name: "Обрати курс →",
    });
}
