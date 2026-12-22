import { type Locator } from "@playwright/test";
import { BasePageLocator } from "../BasePage/BasePageLocators.js";

export class CoursesPageLocator extends BasePageLocator {
    readonly emailInput: Locator = this.page.getByRole("textbox", {
        name: "email",
    });
    readonly passwordInput: Locator = this.page.getByRole("textbox", {
        name: "Пароль",
    });
    readonly loginButton: Locator = this.page.getByRole("button", {
        name: "Увійти",
    });
}
