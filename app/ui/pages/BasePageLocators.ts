import type { Locator, Page } from "@playwright/test";

export abstract class BasePageLocators {
    protected readonly page: Page;

    // Before the header, off the screen until it has the focus
    readonly skipLink: Locator;

    constructor(page: Page) {
        this.page = page;
        this.skipLink = page.getByRole("link", { name: "До вмісту" });
    }
}
