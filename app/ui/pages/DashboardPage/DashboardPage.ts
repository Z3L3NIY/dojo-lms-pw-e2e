import { CourseCard } from "@components";
import { BasePage } from "../BasePage";
import { DashboardPageLocators } from "./DashboardPageLocators";

export class DashboardPage extends BasePage {
    readonly url = "/dashboard";

    readonly locators: DashboardPageLocators = new DashboardPageLocators(
        this.page,
    );

    courseCard(title: string): CourseCard {
        return new CourseCard(
            this.locators.courseCards.filter({
                has: this.page.getByRole("heading", {
                    name: title,
                    level: 2,
                    exact: true,
                }),
            }),
        );
    }
}
