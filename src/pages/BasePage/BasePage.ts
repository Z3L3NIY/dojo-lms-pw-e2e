import { type Page } from "@playwright/test";

export abstract class BasePage {
    protected readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    public getUrl() {
        return this.page.url();
    }

    public getCurrentPage() {
        return this.page;
    }
}
