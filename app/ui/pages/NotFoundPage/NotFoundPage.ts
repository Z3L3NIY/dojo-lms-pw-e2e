import { BasePage } from "../BasePage";
import { NotFoundPageLocators } from "./NotFoundPageLocators";

/** The page of every address that doesn't exist. */
export class NotFoundPage extends BasePage {
    /** One of those addresses. */
    readonly url = "/nope";

    readonly locators: NotFoundPageLocators = new NotFoundPageLocators(
        this.page,
    );

    /** Opens the address and returns the response's status. */
    async openAddress(address: string): Promise<number> {
        const response = await this.page.goto(address);
        if (!response) throw new Error(`No response for ${address}`);
        return response.status();
    }

    async backToCourses(): Promise<void> {
        await this.locators.backToCoursesLink.click();
    }
}
