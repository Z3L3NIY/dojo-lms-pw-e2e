import type { Page } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { CourseFormLocators } from "./CourseFormLocators";

/** The form of a new course, or of a course's settings. */
export class CourseForm extends BaseComponent {
    readonly locators: CourseFormLocators = new CourseFormLocators(this.root);

    constructor(page: Page) {
        super(
            page
                .getByRole("main")
                // CSS: a form without an accessible name has no role
                .locator("form")
                .filter({
                    has: page.getByRole("textbox", { name: "Назва курсу" }),
                }),
        );
    }

    /** Fills in the new course's form and submits it. */
    async create(title: string, published: boolean): Promise<void> {
        await this.locators.titleInput.fill(title);
        await this.locators.publishedCheckbox.setChecked(published);
        await this.locators.createButton.click();
    }
}
