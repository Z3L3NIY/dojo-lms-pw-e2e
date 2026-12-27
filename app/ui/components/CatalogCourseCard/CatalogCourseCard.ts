import { BaseComponent } from "../BaseComponent";
import { CatalogCourseCardLocators } from "./CatalogCourseCardLocators";

/** One course in the catalog. The dashboard's card is a different block: `CourseCard`. */
export class CatalogCourseCard extends BaseComponent {
    readonly locators: CatalogCourseCardLocators =
        new CatalogCourseCardLocators(this.root);

    /** Follows the card's link to the course page. */
    async openCourse(): Promise<void> {
        await this.locators.openLink.click();
    }
}
