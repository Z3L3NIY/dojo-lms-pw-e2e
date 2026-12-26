import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class LessonPageLocators extends BasePageLocators {
    // The chapter's title, picked by the page's chapterHeading(title)
    readonly heading: Locator = this.page
        .getByRole("main")
        .getByRole("heading", { level: 1 });
    // The block with the chapter list
    readonly chapterNavigation: Locator = this.page
        .getByRole("main")
        .getByRole("complementary")
        .filter({
            has: this.page.getByRole("heading", {
                name: "Розділи",
                exact: true,
            }),
        });
    readonly chapterLinks: Locator = this.chapterNavigation.getByRole("link");
    readonly nextChapterLink: Locator = this.page
        .getByRole("main")
        .getByRole("link", { name: "Наступний розділ →", exact: true });
    readonly previousChapterLink: Locator = this.page
        .getByRole("main")
        .getByRole("link", { name: "← Попередній розділ", exact: true });
    readonly notesPanel: Locator = this.page
        .getByRole("main")
        .getByRole("tabpanel", { name: "Конспект" });
    readonly markAsReadButton: Locator = this.notesPanel.getByRole("button", {
        name: "Позначити як прочитане",
        exact: true,
    });
    readonly undoReadButton: Locator = this.notesPanel.getByRole("button", {
        name: "Скасувати позначку прочитання",
        exact: true,
    });
    readonly readMark: Locator = this.notesPanel.getByText(
        "✓ Конспект прочитано",
        { exact: true },
    );
    // The header has a link `Моє навчання` too, without the arrow
    readonly dashboardLink: Locator = this.page
        .getByRole("main")
        .getByRole("link", { name: "← Моє навчання", exact: true });
    readonly exercisesTab: Locator = this.page
        .getByRole("main")
        .getByRole("tablist", { name: "Матеріали розділу" })
        .getByRole("tab", { name: "Вправи", exact: true });
    readonly exercisesPanel: Locator = this.page
        .getByRole("main")
        .getByRole("tabpanel", { name: "Вправи" });
    readonly notesTab: Locator = this.page
        .getByRole("main")
        .getByRole("tablist", { name: "Матеріали розділу" })
        .getByRole("tab", { name: "Конспект", exact: true });
    readonly homeworkTab: Locator = this.page
        .getByRole("main")
        .getByRole("tablist", { name: "Матеріали розділу" })
        .getByRole("tab", { name: "ДЗ", exact: true });
    readonly homeworkPanel: Locator = this.page
        .getByRole("main")
        .getByRole("tabpanel", { name: "ДЗ" });
    readonly homeworkLinks: Locator = this.homeworkPanel.getByRole("link");
    readonly homeworkButtons: Locator = this.homeworkPanel.getByRole("button");
    // Not scoped to the panel: a lesson without the tab mustn't have them anywhere
    readonly answerInput: Locator = this.page
        .getByRole("main")
        .getByRole("textbox", { name: "Відповідь або посилання" });
    readonly submitHomeworkButton: Locator = this.page
        .getByRole("main")
        .getByRole("button", { name: "Надіслати роботу", exact: true });
    readonly resubmitHomeworkButton: Locator = this.page
        .getByRole("main")
        .getByRole("button", { name: "Надіслати повторно", exact: true });
    readonly homeworkError: Locator = this.page
        .getByRole("main")
        .getByRole("alert");
    readonly homeworkAcceptedMark: Locator = this.homeworkPanel.getByText(
        "✓ Домашнє завдання зараховано",
        { exact: true },
    );
}
