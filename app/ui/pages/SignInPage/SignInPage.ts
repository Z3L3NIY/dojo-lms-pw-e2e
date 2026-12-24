import { type Page } from "@playwright/test";
import { BasePage } from "../BasePage/BasePage.js";
import { SignInPageLocator } from "./SignInPageLocator.js";

export class SignInPage extends BasePage {
    readonly locators: SignInPageLocator = new SignInPageLocator(this.page);

    constructor(page: Page) {
        super(page);
    }

    async open() {
        await this.page.goto("/sign-in");
    }

    public async signIn({ email = "", password = "" }) {
        await this.locators.emailInput.fill(email);
        await this.locators.passwordInput.fill(password);
        await this.locators.signInButton.click();
    }
}
