import type { Locator } from "@playwright/test";
import { ExerciseCard } from "@components";
import { BasePage } from "../BasePage";
import { LessonPageLocators } from "./LessonPageLocators";

export class LessonPage extends BasePage {
    readonly url = "/learn";

    readonly locators: LessonPageLocators = new LessonPageLocators(this.page);

    async openById(courseId: string, chapterId: string): Promise<void> {
        await this.page.goto(`${this.url}/${courseId}/${chapterId}`);
    }

    /** The tab isn't kept after a reload. */
    async openExercisesTab(): Promise<void> {
        await this.locators.exercisesTab.click();
    }

    exerciseCard(title: string): ExerciseCard {
        return new ExerciseCard(
            this.locators.exercisesPanel.getByRole("article").filter({
                has: this.page.getByRole("heading", {
                    level: 3,
                    name: title,
                    exact: true,
                }),
            }),
        );
    }

    noteText(text: string): Locator {
        return this.locators.notesPanel.getByText(text, { exact: true });
    }

    chapterHeading(title: string): Locator {
        return this.locators.heading.and(
            this.page.getByRole("heading", { name: title, exact: true }),
        );
    }
}
