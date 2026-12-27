import type { Page } from "@playwright/test";
import type { CourseData } from "@api";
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

    /** Fills the fields that are given. The others, the checkbox too, stay as they are. */
    async fill({
        title,
        description,
        category,
        published,
    }: Partial<CourseData>): Promise<void> {
        const texts = [
            [this.locators.titleInput, title],
            [this.locators.descriptionInput, description],
            [this.locators.categoryInput, category],
        ] as const;
        for (const [input, value] of texts) {
            if (value !== undefined) await input.fill(value);
        }
        if (published !== undefined) {
            await this.locators.publishedCheckbox.setChecked(published);
        }
    }

    /** Fills in the new course's form and submits it. */
    async create(course: CourseData): Promise<void> {
        await this.fill(course);
        await this.clickCreate();
    }

    /** Submits a course's settings as they are filled. */
    async save(): Promise<void> {
        await this.locators.saveButton.click();
    }

    /** Only clicks, to send the new course's form as it is filled. */
    async clickCreate(): Promise<void> {
        await this.locators.createButton.click();
    }
}
