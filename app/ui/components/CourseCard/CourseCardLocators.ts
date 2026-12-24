import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CourseCardLocators extends BaseComponentLocators {
    readonly title: Locator = this.root.getByRole("heading", { level: 2 });
    readonly statusBadge: Locator = this.root.getByText(
        /^(У процесі|Завершено)$/,
    );
    readonly completedChapters: Locator =
        this.root.getByText(/^Завершено розділів:/);
    readonly progressBar: Locator = this.root.getByRole("progressbar");
    readonly percent: Locator = this.root.getByText(/^\d+%$/);
    readonly continueLink: Locator = this.root.getByRole("link", {
        name: "Продовжити →",
    });
}
