import { BaseComponent } from "../BaseComponent";
import { CourseCardLocators } from "./CourseCardLocators";

/** One course on the dashboard. The catalog's card is a different block: `CatalogCourseCard`. */
export class CourseCard extends BaseComponent {
    readonly locators: CourseCardLocators = new CourseCardLocators(this.root);

    async continueLearning(): Promise<void> {
        await this.locators.continueLink.click();
    }
}
