import type { Locator, Response } from "@playwright/test";
import { BasePage } from "../BasePage";
import { CoursePageLocators } from "./CoursePageLocators";

export class CoursePage extends BasePage {
    readonly url = "/courses";

    readonly locators: CoursePageLocators = new CoursePageLocators(this.page);

    async openById(courseId: string): Promise<void> {
        await this.page.goto(`${this.url}/${courseId}`);
    }

    async reload(): Promise<void> {
        await this.page.reload();
    }

    async goToSignIn(): Promise<void> {
        await this.locators.signInToLearnLink.click();
    }

    async enrol(): Promise<void> {
        await this.locators.enrolButton.click();
    }

    async goToLearning(): Promise<void> {
        await this.locators.goToLearningLink.click();
    }

    /** Also returns the server's answer, for tests that check it. */
    async enrolAndGetResponse(courseId: string): Promise<Response> {
        const responsePromise = this.page.waitForResponse(
            (response) =>
                new URL(response.url()).pathname ===
                    `/api/courses/${courseId}/enroll` &&
                response.request().method() === "POST",
        );
        await this.enrol();
        return responsePromise;
    }

    /** Any element with this text, to check that it isn't on the page. */
    pageText(text: string): Locator {
        return this.page.getByText(text);
    }

    /** The chapter's line in the programme, whether or not its title is a link. */
    chapterItem(title: string): Locator {
        return this.locators.programme
            .getByRole("listitem")
            .filter({ hasText: title });
    }

    chapterLink(title: string): Locator {
        return this.locators.programme.getByRole("link", {
            name: title,
            exact: true,
        });
    }
}
