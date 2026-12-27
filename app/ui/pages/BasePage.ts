import type { Page } from "@playwright/test";
import { Header } from "@components";

export abstract class BasePage {
    /** Path only: Playwright adds `baseURL`. */
    abstract readonly url: string;

    readonly header: Header;

    protected readonly page: Page;

    constructor(page: Page) {
        this.page = page;
        this.header = new Header(page);
    }

    async open(): Promise<void> {
        await this.page.goto(this.url);
    }

    async reload(): Promise<void> {
        await this.page.reload();
    }

    /** The browser's Back button. */
    async goBack(): Promise<void> {
        // Inside the app it's a client-side navigation: no `load` event follows
        await this.page.goBack({ waitUntil: "commit" });
    }

    /** The browser's Forward button. */
    async goForward(): Promise<void> {
        // As in `goBack`
        await this.page.goForward({ waitUntil: "commit" });
    }
}
