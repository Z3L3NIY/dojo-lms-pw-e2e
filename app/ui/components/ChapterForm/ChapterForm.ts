import type { Page } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { ChapterFormLocators } from "./ChapterFormLocators";

/** The form of a new chapter, or of a chapter's content. */
export class ChapterForm extends BaseComponent {
    readonly locators: ChapterFormLocators = new ChapterFormLocators(this.root);

    constructor(page: Page) {
        super(
            page
                .getByRole("main")
                // CSS: a form without an accessible name has no role
                .locator("form")
                .filter({ has: page.getByLabel("Назва розділу") }),
        );
    }

    /** Fills in the new chapter's form and submits it. */
    async create(title: string, published: boolean): Promise<void> {
        await this.locators.titleInput.fill(title);
        await this.locators.publishedCheckbox.setChecked(published);
        await this.locators.createButton.click();
    }
}
