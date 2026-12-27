import { expect, type Locator } from "@playwright/test";
import { ChapterForm, ExerciseEditor, OrderList } from "@components";
import {
    acceptConfirm,
    acceptConfirmOnly,
    dismissConfirmAndGetText,
} from "@utils";
import { BasePage } from "../BasePage";
import { AdminChapterPageLocators } from "./AdminChapterPageLocators";

export class AdminChapterPage extends BasePage {
    readonly url = "/admin/courses";

    readonly locators: AdminChapterPageLocators = new AdminChapterPageLocators(
        this.page,
    );

    readonly chapterForm: ChapterForm = new ChapterForm(this.page);

    readonly exerciseList: OrderList = new OrderList(
        this.locators.exercisesSection.getByRole("list"),
    );

    readonly newExercise: ExerciseEditor = this.editor("Нова вправа");

    async openById(courseId: string, chapterId: string): Promise<void> {
        await this.page.goto(`${this.url}/${courseId}/chapters/${chapterId}`);
    }

    /** The editor of an existing exercise. */
    exerciseEditor(title: string, type: "Тест" | "JavaScript"): ExerciseEditor {
        return this.editor(`${title} · ${type}`);
    }

    chapterHeading(title: string): Locator {
        return this.locators.heading.and(
            this.page.getByRole("heading", { name: title, exact: true }),
        );
    }

    /** `Вправи (<count>)`. */
    exercisesHeading(count: number): Locator {
        return this.locators.exercisesSection.getByRole("heading", {
            level: 2,
            name: `Вправи (${count})`,
            exact: true,
        });
    }

    /** Accepts the browser's native confirm and returns its text. */
    async deleteChapterAndGetConfirmText(
        courseId: string,
        chapterId: string,
    ): Promise<string> {
        const { confirmText, response } = await acceptConfirm(
            this.locators.deleteChapterButton,
            (answer) =>
                answer.request().method() === "DELETE" &&
                new URL(answer.url()).pathname ===
                    `/api/courses/${courseId}/chapters/${chapterId}`,
        );
        expect(response.status(), await response.text()).toBe(200);
        return confirmText;
    }

    /** Dismisses the confirm of `Видалити розділ` and returns its text. */
    async cancelDeleteChapterAndGetConfirmText(): Promise<string> {
        return dismissConfirmAndGetText(this.locators.deleteChapterButton);
    }

    /** Accepts the confirm of `Видалити розділ` without waiting for a response, which may never come. */
    async attemptDeleteChapter(): Promise<void> {
        await acceptConfirmOnly(this.locators.deleteChapterButton);
    }

    private editor(summary: string): ExerciseEditor {
        return new ExerciseEditor(
            this.locators.exercisesSection.getByRole("group").filter({
                has: this.page.getByText(summary, { exact: true }),
            }),
        );
    }
}
