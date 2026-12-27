import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class ParticipantRowLocators extends BaseComponentLocators {
    readonly name: Locator = this.root.getByRole("strong");
    // The row's only paragraph: a status or an alert has a role of its own
    readonly email: Locator = this.root.getByRole("paragraph");
    readonly revokeAccessButton: Locator = this.root.getByRole("button", {
        name: "Відкликати доступ",
    });

    // Why the access couldn't be revoked
    readonly errorMessage: Locator = this.root.getByRole("alert");
}
