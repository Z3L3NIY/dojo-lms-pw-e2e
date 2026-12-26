import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";
import type { ChapterData } from "./ChapterController.types";

export class ChapterController extends BaseController {
    /** Adds the chapter as the course's last one and returns its ID. */
    async createChapter(courseId: string, data: ChapterData): Promise<string> {
        const response = await this.createChapterRequest(courseId, data);
        await this.checkStatus(response, 201);
        const { id } = (await response.json()) as { id: string };
        return id;
    }

    async createChapterRequest(
        courseId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `/api/courses/${courseId}/chapters`,
            { data },
            options,
        );
    }
}
