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
    // Also the file links, if the course has files
    readonly chapterLinks: Locator = this.chapterNavigation.getByRole("link");
    // The course's files are listed in the block of the chapter list, and only if there are any
    readonly courseFilesHeading: Locator = this.chapterNavigation.getByRole(
        "heading",
        { level: 3, name: "Файли курсу", exact: true },
    );
    // Only the file links: each name ends with an arrow
    readonly courseFileLinks: Locator = this.chapterNavigation.getByRole(
        "link",
        { name: /↓$/ },
    );
    // No role or name tells the current link from the others
    readonly currentChapterLink: Locator = this.chapterNavigation.locator(
        '[aria-current="page"]',
    );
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
    // Why the read mark couldn't be changed
    readonly readMarkError: Locator = this.notesPanel.getByRole("alert");
    readonly undoReadButton: Locator = this.notesPanel.getByRole("button", {
        name: "Скасувати позначку прочитання",
        exact: true,
    });
    readonly readMark: Locator = this.notesPanel.getByText(
        "✓ Конспект прочитано",
        { exact: true },
    );
    // Replaces the link to the next chapter in the last one
    readonly resultsLink: Locator = this.page
        .getByRole("main")
        .getByRole("link", { name: "До результатів →", exact: true });
    // The header has a link `Моє навчання` too, without the arrow
    readonly dashboardLink: Locator = this.page
        .getByRole("main")
        .getByRole("link", { name: "← Моє навчання", exact: true });
    readonly tablist: Locator = this.page
        .getByRole("main")
        .getByRole("tablist", { name: "Матеріали розділу" });
    readonly tabs: Locator = this.tablist.getByRole("tab");
    readonly exercisesTab: Locator = this.tablist.getByRole("tab", {
        name: "Вправи",
        exact: true,
    });
    readonly exercisesPanel: Locator = this.page
        .getByRole("main")
        .getByRole("tabpanel", { name: "Вправи" });
    // One per exercise, in the page's order
    readonly exerciseHeadings: Locator = this.exercisesPanel.getByRole(
        "heading",
        { level: 3 },
    );
    readonly notesTab: Locator = this.tablist.getByRole("tab", {
        name: "Конспект",
        exact: true,
    });
    readonly homeworkTab: Locator = this.tablist.getByRole("tab", {
        name: "ДЗ",
        exact: true,
    });
    readonly videoTab: Locator = this.tablist.getByRole("tab", {
        name: "Відео",
        exact: true,
    });
    readonly videoPanel: Locator = this.page
        .getByRole("main")
        .getByRole("tabpanel", { name: "Відео" });
    // A video element has no role
    readonly videoPlayer: Locator = this.videoPanel.locator("video");
    readonly videoLink: Locator = this.videoPanel.getByRole("link", {
        name: "Відкрити відео →",
        exact: true,
    });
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

    // The formatted Markdown of the notes
    readonly notesHeadings: Locator = this.notesPanel.getByRole("heading", {
        level: 2,
    });
    readonly notesListItems: Locator = this.notesPanel.getByRole("listitem");
    readonly notesBoldText: Locator = this.notesPanel.getByRole("strong");
    readonly notesCode: Locator = this.notesPanel.getByRole("code");
    readonly notesTable: Locator = this.notesPanel.getByRole("table");
    readonly notesColumnHeaders: Locator =
        this.notesTable.getByRole("columnheader");
    readonly notesCells: Locator = this.notesTable.getByRole("cell");

    // Elements that raw HTML would create: CSS, because they have no common role
    readonly notesRawHtmlElements: Locator =
        this.notesPanel.locator("script, img, b");
    readonly homeworkRawHtmlElements: Locator =
        this.homeworkPanel.locator("script, img, b");

    // The panel's only button. No name: it reads `Зачекайте…` while the request runs
    readonly readMarkButton: Locator = this.notesPanel.getByRole("button");
    // Why the homework couldn't be sent, inside its tab
    readonly homeworkPanelError: Locator =
        this.homeworkPanel.getByRole("alert");
}
