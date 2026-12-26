import { BaseComponent } from "../BaseComponent";
import { CatalogCourseCardLocators } from "./CatalogCourseCardLocators";

/** One course in the catalog. The dashboard's card is a different block: `CourseCard`. */
export class CatalogCourseCard extends BaseComponent {
    readonly locators: CatalogCourseCardLocators =
        new CatalogCourseCardLocators(this.root);
}
