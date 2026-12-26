import type { Locator } from "@playwright/test";
import { BasePage } from "../BasePage";
import { LessonPageLocators } from "./LessonPageLocators";

export class LessonPage extends BasePage {
    readonly url = "/learn";

    readonly locators: LessonPageLocators = new LessonPageLocators(this.page);

    noteText(text: string): Locator {
        return this.locators.notesPanel.getByText(text, { exact: true });
    }

    chapterHeading(title: string): Locator {
        return this.locators.heading.and(
            this.page.getByRole("heading", { name: title, exact: true }),
        );
    }
}
