import type { Credentials } from "@api";
import { BasePage } from "../BasePage";
import { SignInPageLocators } from "./SignInPageLocators";

export class SignInPage extends BasePage {
    readonly url = "/sign-in";

    readonly locators: SignInPageLocators = new SignInPageLocators(this.page);

    async signIn(credentials: Credentials): Promise<void> {
        await this.fillForm(credentials);
        await this.submit();
    }

    /** Only fills: nothing is sent. */
    async fillForm({ email, password }: Credentials): Promise<void> {
        await this.locators.emailInput.fill(email);
        await this.locators.passwordInput.fill(password);
    }

    async goToSignUp(): Promise<void> {
        await this.locators.signUpLink.click();
    }

    /** Only clicks the form's button. */
    async submit(): Promise<void> {
        await this.locators.signInButton.click();
    }

    async pressEnterInPassword(): Promise<void> {
        await this.locators.passwordInput.press("Enter");
    }
}
