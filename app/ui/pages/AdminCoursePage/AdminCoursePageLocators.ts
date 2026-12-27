import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class AdminCoursePageLocators extends BasePageLocators {
    // The course's title
    readonly heading: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { level: 1 });
    readonly newChapterSummary: Locator = this.page
        .getByRole("main")
        .getByText("Новий розділ", { exact: true });

    // CSS: the blocks are sections without accessible names
    private readonly panels: Locator = this.page
        .getByRole("main")
        .locator("section.panel");

    readonly homeworkSection: Locator = this.panels.filter({
        has: this.page.getByRole("heading", {
            level: 2,
            name: "Домашні роботи",
        }),
    });
    readonly noHomeworkMessage: Locator = this.homeworkSection.getByText(
        "Робіт на перевірку поки немає.",
        { exact: true },
    );
    readonly participantsHeading: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { level: 2, name: /^Учасники/ });
    readonly viewCourseLink: Locator = this.page
        .getByRole("main")
        .getByRole("link", { name: "Переглянути курс" });
    readonly alerts: Locator = this.page.getByRole("main").getByRole("alert");

    readonly chaptersSection: Locator = this.panels.filter({
        has: this.page.getByRole("heading", {
            level: 2,
            name: "Розділи",
            exact: true,
        }),
    });
    readonly chapterItems: Locator = this.chaptersSection.getByRole("listitem");

    readonly materialsSection: Locator = this.panels.filter({
        has: this.page.getByRole("heading", {
            level: 2,
            name: "Матеріали курсу",
        }),
    });
    readonly fileItems: Locator = this.materialsSection.getByRole("listitem");
    // One per file, in the list's order
    readonly fileLinks: Locator = this.materialsSection.getByRole("link");
    // Why a file couldn't be added
    readonly fileError: Locator = this.materialsSection.getByRole("alert");
    readonly fileInput: Locator =
        this.materialsSection.getByLabel("Файл до 5 MB");
    readonly addFileButton: Locator = this.materialsSection.getByRole(
        "button",
        {
            name: "Додати файл",
        },
    );
    readonly deleteFileButtons: Locator = this.materialsSection.getByRole(
        "button",
        { name: "Видалити файл" },
    );

    readonly participantsSection: Locator = this.panels.filter({
        has: this.page.getByRole("heading", { level: 2, name: /^Учасники/ }),
    });
    // One item = one ParticipantRow, built by the page's participantRow(email)
    readonly participantItems: Locator =
        this.participantsSection.getByRole("listitem");
    // Of the add form: a row has a status or an alert only after its own revoke
    readonly participantSavedStatus: Locator =
        this.participantsSection.getByRole("status");
    readonly participantError: Locator =
        this.participantsSection.getByRole("alert");

    readonly studentEmailInput: Locator = this.page
        .getByRole("main")
        .getByRole("textbox", { name: "Email студента" });
    readonly addStudentButton: Locator = this.page
        .getByRole("main")
        .getByRole("button", { name: "Додати учасника" });
    readonly revokeAccessButtons: Locator = this.page
        .getByRole("main")
        .getByRole("button", { name: "Відкликати доступ" });

    readonly deleteCourseButton: Locator = this.page
        .getByRole("main")
        .getByRole("button", { name: "Видалити курс" });

    // Why the course couldn't be deleted
    readonly deleteCourseError: Locator = this.panels
        .filter({
            has: this.page.getByRole("heading", {
                level: 2,
                name: "Видалення курсу",
            }),
        })
        .getByRole("alert");
    // Why a file couldn't be deleted
    readonly fileDeleteError: Locator = this.fileItems.getByRole("alert");
    // The upload form's only button. No name, for checks of its text while the request runs
    readonly uploadButton: Locator = this.materialsSection
        // CSS: a form without an accessible name has no role
        .locator("form")
        .filter({ has: this.page.getByLabel("Файл до 5 MB") })
        // CSS: the file input has the role `button` too
        .locator("button");
}
