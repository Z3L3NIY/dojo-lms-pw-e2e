import type { Page } from "@playwright/test";
import type { ChapterData } from "@api";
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

    /** Fills the fields that are given, empty strings too. The others stay as they are. */
    async fill({
        title,
        notes,
        video_url,
        homework,
        published,
    }: Partial<ChapterData>): Promise<void> {
        const texts = [
            [this.locators.titleInput, title],
            [this.locators.notesInput, notes],
            [this.locators.videoInput, video_url],
            [this.locators.homeworkInput, homework],
        ] as const;
        for (const [input, value] of texts) {
            if (value !== undefined) await input.fill(value);
        }
        if (published !== undefined) {
            await this.locators.publishedCheckbox.setChecked(published);
        }
    }

    /** Fills in the new chapter's form and submits it. */
    async create(title: string, published: boolean): Promise<void> {
        await this.fill({ title, published });
        await this.clickCreate();
    }

    /** Submits a chapter's content as it is filled. */
    async save(): Promise<void> {
        await this.locators.saveButton.click();
    }

    /** Only clicks, to send the new chapter's form as it is filled. */
    async clickCreate(): Promise<void> {
        await this.locators.createButton.click();
    }
}
