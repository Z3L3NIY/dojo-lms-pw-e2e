import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CoursePageLocators extends BasePageLocators {
    readonly enrolButton: Locator = this.page
        .getByRole("main")
        .getByRole("button", { name: "Записатися на курс" });
    readonly goToLearningLink: Locator = this.page
        .getByRole("main")
        .getByRole("link", { name: "Перейти до навчання" });
    // Replaces the button in a course without published chapters
    readonly enrolledMessage: Locator = this.page
        .getByRole("main")
        .getByRole("complementary")
        .getByText(/^Ви записані на курс/);
    // The list has no name of its own, and the description may contain lists too: XPath finds the one after the heading
    readonly programme: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { name: "Програма курсу", exact: true })
        .locator("xpath=following-sibling::ol[1]");
    readonly errorMessage: Locator = this.page
        .getByRole("main")
        .getByRole("alert");
}
