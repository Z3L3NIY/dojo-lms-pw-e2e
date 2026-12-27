import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class SignInPageLocators extends BasePageLocators {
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

    // The form's only button. No name: it reads `Зачекайте…` while the request runs
    readonly submitButton: Locator = this.page
        .getByRole("main")
        .getByRole("button");
}
