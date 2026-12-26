import type { Credentials } from "@api";
import { BasePage } from "../BasePage";
import { SignInPageLocators } from "./SignInPageLocators";

export class SignInPage extends BasePage {
    readonly url = "/sign-in";

    readonly locators: SignInPageLocators = new SignInPageLocators(this.page);

    async signIn({ email, password }: Credentials): Promise<void> {
        await this.locators.emailInput.fill(email);
        await this.locators.passwordInput.fill(password);
        await this.locators.signInButton.click();
    }

    async goToSignUp(): Promise<void> {
        await this.locators.signUpLink.click();
    }
}
