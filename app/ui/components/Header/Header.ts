import type { Page } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { HeaderLocators } from "./HeaderLocators";

export class Header extends BaseComponent {
    readonly locators: HeaderLocators = new HeaderLocators(this.root);

    constructor(page: Page) {
        super(page.getByRole("banner"));
    }

    async goToSignIn(): Promise<void> {
        await this.locators.signInLink.click();
    }

    async goToSignUp(): Promise<void> {
        await this.locators.signUpLink.click();
    }

    async signOut(): Promise<void> {
        await this.locators.signOutButton.click();
    }

    async goToCourses(): Promise<void> {
        await this.locators.coursesLink.click();
    }

    /** The brand `dojo` links to the catalog. */
    async goToBrand(): Promise<void> {
        await this.locators.brandLink.click();
    }

    async goToDashboard(): Promise<void> {
        await this.locators.dashboardLink.click();
    }

    async goToManageCourses(): Promise<void> {
        await this.locators.manageCoursesLink.click();
    }
}
