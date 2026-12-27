import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CoursePageLocators extends BasePageLocators {
    readonly courseTitle: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { level: 1 });
    // The rendered Markdown has no role or name: its class is the only way to tell it from the rest of the page
    readonly description: Locator = this.page
        .getByRole("main")
        .locator(".prose");
    readonly descriptionHeading: Locator = this.description.getByRole(
        "heading",
        { level: 2 },
    );
    readonly descriptionListItems: Locator =
        this.description.getByRole("listitem");
    readonly descriptionBoldText: Locator =
        this.description.getByRole("strong");
    readonly descriptionLink: Locator = this.description.getByRole("link");
    // Elements that raw HTML would create: CSS, because they have no common role
    readonly descriptionRawHtmlElements: Locator =
        this.description.locator("script, img, b");
    readonly signInToLearnLink: Locator = this.page
        .getByRole("main")
        .getByRole("link", { name: "Увійти для навчання" });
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
    readonly programmeHeading: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { name: "Програма курсу", exact: true });
    // The list has no name of its own, and the description may contain lists too: XPath finds the one after the heading
    readonly programme: Locator = this.programmeHeading.locator(
        "xpath=following-sibling::ol[1]",
    );
    // Every line, so that an unexpected one fails a check of the whole programme
    readonly programmeItems: Locator = this.programme.getByRole("listitem");
    // Shown in the programme of a course without published chapters
    readonly noChaptersMessage: Locator = this.page
        .getByRole("main")
        .getByText("Розділи ще готуються.", { exact: true });
    // The link of the 404 page
    readonly backToCoursesLink: Locator = this.page
        .getByRole("main")
        .getByRole("link", { name: "Повернутися до курсів →" });
    readonly errorMessage: Locator = this.page
        .getByRole("main")
        .getByRole("alert");
}
