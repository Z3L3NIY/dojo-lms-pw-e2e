import { BasePage } from "../BasePage";
import { CoursesPageLocators } from "./CoursesPageLocators";

export class CoursesPage extends BasePage {
    readonly url = "/courses";

    readonly locators: CoursesPageLocators = new CoursesPageLocators(this.page);
}
