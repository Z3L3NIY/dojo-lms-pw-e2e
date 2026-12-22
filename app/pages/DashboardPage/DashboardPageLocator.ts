import { type Locator } from "@playwright/test";
import { BasePageLocator } from "../BasePage/BasePageLocators.js";

export class DashboardPageLocator extends BasePageLocator {
    readonly heading: Locator = this.page.getByRole("heading", {
        name: "Моє навчання",
        level: 1,
    });
    readonly greeting: Locator = this.page
        .getByRole("paragraph")
        .filter({ hasText: /^Вітаємо,/ });
    readonly loginButton: Locator = this.page.getByRole("button", {
        name: "Увійти",
    });

    // Locators for an empty state
    readonly emptyStateMessage: Locator = this.page
        .getByRole("paragraph")
        .filter({ hasText: "Ви ще не записані на курси." });
    readonly chooseCourseLink: Locator = this.page.getByRole("link", {
        name: /Обрати курс/,
    });

    // Locators for a course card and its elements
    readonly courseCards: Locator = this.page.getByRole("article");

    courseCard(title: string): Locator {
        return this.courseCards.filter({
            has: this.page.getByRole("heading", { name: title, level: 2 }),
        });
    }

    courseTitle(title: string): Locator {
        return this.courseCard(title).getByRole("heading", { level: 2 });
    }

    courseProgressBar(title: string): Locator {
        return this.courseCard(title).getByRole("progressbar", {
            name: `Прогрес: ${title}`,
        });
    }

    courseSectionsCompleted(title: string): Locator {
        return this.courseCard(title)
            .getByRole("paragraph")
            .filter({ hasText: /^Завершено розділів:/ });
    }

    courseContinueLink(title: string): Locator {
        return this.courseCard(title).getByRole("link", { name: /Продовжити/ });
    }

    // <span> elements have no role, so these two use getByText
    courseStatusBadge(title: string): Locator {
        return this.courseCard(title).getByText(/^(У процесі|Завершено)$/);
    }

    coursePercent(title: string): Locator {
        return this.courseCard(title).getByText(/^\d+%$/);
    }
}
