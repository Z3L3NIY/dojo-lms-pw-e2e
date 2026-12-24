import type { Page } from "@playwright/test";
import { BaseComponent } from "../BaseComponent/BaseComponent";
import { HeaderComponentLocator } from "./HeaderComponentLocator";

export class HeaderComponent extends BaseComponent {
    readonly locators: HeaderComponentLocator = new HeaderComponentLocator(
        this.page,
    );

    constructor(page: Page) {
        super(page);
    }
}
