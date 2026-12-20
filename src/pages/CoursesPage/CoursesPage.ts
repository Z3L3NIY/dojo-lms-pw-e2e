import type { Page } from "@playwright/test";
import { BasePage } from "../BasePage/BasePage.js";
import { CoursesPageLocator } from "./CoursesPageLocator.js";

export class CoursesPage extends BasePage {
    readonly locators: CoursesPageLocator = new CoursesPageLocator(this.page);

    constructor(page: Page) {
        super(page);
    }

    async open() {
        await this.page.goto("/courses");
    }
}
