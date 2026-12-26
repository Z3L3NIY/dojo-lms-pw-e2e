import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class AdminCourseItemLocators extends BaseComponentLocators {
    readonly statusBadge: Locator = this.root.getByText(
        /^(Опубліковано|Чернетка)$/,
    );
}
