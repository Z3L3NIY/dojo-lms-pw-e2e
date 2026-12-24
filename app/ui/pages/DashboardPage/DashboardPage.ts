import type { Page } from "@playwright/test";
import { BasePage } from "../BasePage/BasePage";
import { DashboardPageLocator } from "./DashboardPageLocator";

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
