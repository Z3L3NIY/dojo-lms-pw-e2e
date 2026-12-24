import { type Locator } from "@playwright/test";
import { BasePageLocator } from "../BasePage/BasePageLocators.js";

export class SignUpPageLocator extends BasePageLocator {
    readonly heading: Locator = this.page.getByRole("heading", {
        name: "Створити обліковий запис",
        level: 1,
    });
    readonly nameInput: Locator = this.page.getByRole("textbox", {
        name: "Ім’я",
    });
    readonly emailInput: Locator = this.page.getByRole("textbox", {
        name: "Email",
    });
    readonly passwordInput: Locator = this.page.getByRole("textbox", {
        name: "Пароль",
    });
    readonly signUpButton: Locator = this.page.getByRole("button", {
        name: "Зареєструватися",
    });
    readonly errorMessage: Locator = this.page
        .getByRole("main")
        .getByRole("alert");
    readonly signInLink: Locator = this.page.getByRole("link", {
        name: "Уже маєте обліковий запис? Увійти",
    });
}
