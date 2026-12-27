import { BaseComponent } from "../BaseComponent";
import { ParticipantRowLocators } from "./ParticipantRowLocators";

/** One participant of a course on the admin course page. */
export class ParticipantRow extends BaseComponent {
    readonly locators: ParticipantRowLocators = new ParticipantRowLocators(
        this.root,
    );
}
