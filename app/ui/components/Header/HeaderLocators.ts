import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class HeaderLocators extends BaseComponentLocators {
    readonly brandLink: Locator = this.root.getByRole("link", { name: "dojo" });
    readonly coursesLink: Locator = this.root.getByRole("link", {
        name: "Курси",
    });

    // Guest only
    readonly signInLink: Locator = this.root.getByRole("link", {
        name: "Увійти",
    });
    readonly signUpLink: Locator = this.root.getByRole("link", {
        name: "Зареєструватися",
    });

    // Signed-in users only
    readonly dashboardLink: Locator = this.root.getByRole("link", {
        name: "Моє навчання",
    });
    // CSS: the name is a plain <span> whose text differs for every user
    readonly username: Locator = this.root.locator(".username");
    readonly signOutButton: Locator = this.root.getByRole("button", {
        name: "Вийти",
    });

    // Admin only
    readonly manageCoursesLink: Locator = this.root.getByRole("link", {
        name: "Керування курсами",
    });

    readonly navigation: Locator = this.root.getByRole("navigation", {
        name: "Головна навігація",
        exact: true,
    });
    readonly navigationCoursesLink: Locator = this.navigation.getByRole(
        "link",
        { name: "Курси" },
    );
    // Why the sign-out failed
    readonly errorMessage: Locator = this.root.getByRole("alert");
}
