import type { Request } from "@playwright/test";
import { CourseCard } from "@components";
import { BasePage } from "../BasePage";
import { DashboardPageLocators } from "./DashboardPageLocators";

export class DashboardPage extends BasePage {
    readonly url = "/dashboard";

    readonly locators: DashboardPageLocators = new DashboardPageLocators(
        this.page,
    );

    /** Also returns the browser's request for the page, for tests that check it. */
    async openAndGetRequest(): Promise<Request> {
        const requestPromise = this.page.waitForRequest(
            (request) =>
                new URL(request.url()).pathname === this.url &&
                request.isNavigationRequest(),
        );
        await this.open();
        return requestPromise;
    }

    /** The link of the empty dashboard. */
    async chooseCourse(): Promise<void> {
        await this.locators.chooseCourseLink.click();
    }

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
