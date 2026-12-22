import { type Page } from "@playwright/test";
import { BasePage } from "../BasePage/BasePage.js";
import { SignUpPageLocator } from "./SignUpPageLocator.js";

export class SignUpPage extends BasePage {
    readonly locators: SignUpPageLocator = new SignUpPageLocator(this.page);

    constructor(page: Page) {
        super(page);
    }

    async open() {
        await this.page.goto("/sign-up");
    }

    public async signUp({ name = "", email = "", password = "" }) {
        await this.locators.nameInput.fill(name);
        await this.locators.emailInput.fill(email);
        await this.locators.passwordInput.fill(password);
        await this.locators.signUpButton.click();
    }
}
