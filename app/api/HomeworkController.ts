import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";
import type { ReviewData } from "./HomeworkController.types";

export class HomeworkController extends BaseController {
    /** Sends the signed-in user's homework for the chapter. */
    async submitHomework(
        courseId: string,
        chapterId: string,
        content: string,
    ): Promise<void> {
        const response = await this.submitHomeworkRequest(courseId, chapterId, {
            content,
        });
        await this.checkStatus(response, 200);
    }

    async submitHomeworkRequest(
        courseId: string,
        chapterId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `/api/courses/${courseId}/chapters/${chapterId}/homework`,
            { data },
            options,
        );
    }

    async reviewHomework(
        courseId: string,
        submissionId: string,
        data: ReviewData,
    ): Promise<void> {
        const response = await this.reviewHomeworkRequest(
            courseId,
            submissionId,
            data,
        );
        await this.checkStatus(response, 200);
    }

    async reviewHomeworkRequest(
        courseId: string,
        submissionId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "PATCH",
            `/api/courses/${courseId}/reviews/${submissionId}`,
            { data },
            options,
        );
    }
}
