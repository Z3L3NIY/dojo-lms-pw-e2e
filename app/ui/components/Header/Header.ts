import type { Page } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { HeaderLocators } from "./HeaderLocators";

export class Header extends BaseComponent {
    readonly locators: HeaderLocators = new HeaderLocators(this.root);

    constructor(page: Page) {
        super(page.getByRole("banner"));
    }

    async signOut(): Promise<void> {
        await this.locators.signOutButton.click();
    }
}
