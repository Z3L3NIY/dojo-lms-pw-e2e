import { ChapterForm } from "@components";
import { BasePage } from "../BasePage";
import { AdminChapterPageLocators } from "./AdminChapterPageLocators";

export class AdminChapterPage extends BasePage {
    readonly url = "/admin/courses";

    readonly locators: AdminChapterPageLocators = new AdminChapterPageLocators(
        this.page,
    );

    readonly chapterForm: ChapterForm = new ChapterForm(this.page);

    async openById(courseId: string, chapterId: string): Promise<void> {
        await this.page.goto(`${this.url}/${courseId}/chapters/${chapterId}`);
    }
}
