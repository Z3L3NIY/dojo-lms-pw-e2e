import type { Locator, Page } from "@playwright/test";

export abstract class BaseComponent {
    protected readonly root: Locator;

    constructor(root: Locator) {
        this.root = root;
    }

    protected get page(): Page {
        return this.root.page();
    }
}
