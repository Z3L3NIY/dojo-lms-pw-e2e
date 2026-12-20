import { type Locator } from "@playwright/test";
import { BasePageLocator } from "../BasePage/BasePageLocators.js";

export class SignInPageLocator extends BasePageLocator {
    readonly heading: Locator = this.page.getByRole("heading", {
        name: "Увійти до навчання",
        level: 1,
    });
    readonly emailInput: Locator = this.page.getByRole("textbox", {
        name: "Email",
    });
    readonly passwordInput: Locator = this.page.getByRole("textbox", {
        name: "Пароль",
    });
    readonly signInButton: Locator = this.page.getByRole("button", {
        name: "Увійти",
    });
    readonly errorMessage: Locator = this.page
        .getByRole("main")
        .getByRole("alert");
    readonly signUpLink: Locator = this.page.getByRole("link", {
        name: "Створити обліковий запис",
    });
}
