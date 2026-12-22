import type { Locator } from "@playwright/test";
import { BaseComponentLocator } from "../BaseComponent/BaseComponentLocator.js";

export class HeaderComponentLocator extends BaseComponentLocator {
    readonly root: Locator = this.page.getByRole("banner");
    readonly nav: Locator = this.root.getByRole("navigation", {
        name: "Головна навігація",
    });
    readonly brandLink: Locator = this.root.getByRole("link", { name: "dojo" });
    readonly coursesLink: Locator = this.root.getByRole("link", {
        name: "Курси",
    });

    // Unique locators available for a Guest (anyone not logged in)
    readonly signInLink: Locator = this.root.getByRole("link", {
        name: "Увійти",
    });
    readonly signUpLink: Locator = this.root.getByRole("link", {
        name: "Зареєструватися",
    });

    // Unique locators for any logged in user
    readonly dashboardLink: Locator = this.root.getByRole("link", {
        name: "Моє навчання",
    });
    readonly username: Locator = this.root.locator(".username");
    readonly signOutButton: Locator = this.root.getByRole("button", {
        name: "Вийти",
    });

    // Unique locators available for a Student
    // None

    // Unique locators available for an Admin
    readonly manageCoursesLink: Locator = this.root.getByRole("link", {
        name: "Керування курсами",
    });
}
