import { BaseComponent } from "../BaseComponent";
import { AdminCourseItemLocators } from "./AdminCourseItemLocators";

/** One course in the list of course management. */
export class AdminCourseItem extends BaseComponent {
    readonly locators: AdminCourseItemLocators = new AdminCourseItemLocators(
        this.root,
    );
}
