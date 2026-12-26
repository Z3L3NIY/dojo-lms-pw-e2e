import { BasePage } from "../BasePage";
import { AdminCoursesPageLocators } from "./AdminCoursesPageLocators";

export class AdminCoursesPage extends BasePage {
    readonly url = "/admin/courses";

    readonly locators: AdminCoursesPageLocators = new AdminCoursesPageLocators(
        this.page,
    );

    /** Opens `/admin`, which has no page of its own and redirects here. */
    async openAdminRoot(): Promise<void> {
        await this.page.goto("/admin");
    }
}
