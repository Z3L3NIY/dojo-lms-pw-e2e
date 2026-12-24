import type { Locator } from "@playwright/test";

export abstract class BaseComponentLocators {
    readonly root: Locator;

    constructor(root: Locator) {
        this.root = root;
    }
}
