import type { Page } from "@playwright/test";
import { BasePage } from "../BasePage/BasePage.js";
import { DashboardPageLocator } from "./DashboardPageLocator.js";

export class DashboardPage extends BasePage {
    readonly locators: DashboardPageLocator = new DashboardPageLocator(
        this.page,
    );

    constructor(page: Page) {
        super(page);
    }

    async open() {
        await this.page.goto("/dashboard");
    }
}
