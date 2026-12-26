import { expect, type Response } from "@playwright/test";
import type { SignUpData, User } from "@api";
import { BasePage } from "../BasePage";
import { SignUpPageLocators } from "./SignUpPageLocators";

const isSignUp = (response: Response): boolean =>
    new URL(response.url()).pathname === "/api/auth/sign-up" &&
    response.request().method() === "POST";

export class SignUpPage extends BasePage {
    readonly url = "/sign-up";

    readonly locators: SignUpPageLocators = new SignUpPageLocators(this.page);

    /** Signs up a new student and returns the user's ID. */
    async signUp(student: SignUpData): Promise<string> {
        const responsePromise = this.page.waitForResponse(isSignUp);
        await this.attemptSignUp(student);
        const response = await responsePromise;

        expect(response.status(), await response.text()).toBe(201);
        const { user } = (await response.json()) as { user: User };
        return user.id;
    }

    /**
     * Submits input that the app should reject, and waits for the answer without checking it.
     * Returns the user's ID if the app created one anyway, so that it can be cleaned up.
     */
    async signUpIfAccepted(student: SignUpData): Promise<string | undefined> {
        const responsePromise = this.page.waitForResponse(isSignUp);
        await this.attemptSignUp(student);
        const response = await responsePromise;

        if (response.status() !== 201) return undefined;
        const { user } = (await response.json()) as { user: User };
        return user.id;
    }

    /** Only fills in and submits the form, for input that the app rejects. */
    async attemptSignUp({ name, email, password }: SignUpData): Promise<void> {
        await this.locators.nameInput.fill(name);
        await this.locators.emailInput.fill(email);
        await this.locators.passwordInput.fill(password);
        await this.locators.signUpButton.click();
    }

    async goToSignIn(): Promise<void> {
        await this.locators.signInLink.click();
    }
}
