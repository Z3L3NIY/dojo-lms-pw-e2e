import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";
import type { ChapterData, Lesson } from "./ChapterController.types";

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

    /** The lesson as its reader sees it, with their own progress. */
    async getChapter(courseId: string, chapterId: string): Promise<Lesson> {
        const response = await this.getChapterRequest(courseId, chapterId);
        await this.checkStatus(response, 200);
        return (await response.json()) as Lesson;
    }

    /** The ID of the user's homework, for its review. No endpoint lists submissions. */
    async getSubmissionId(
        courseId: string,
        chapterId: string,
    ): Promise<string> {
        const { submission } = await this.getChapter(courseId, chapterId);
        if (!submission) {
            throw new Error(`No homework was sent for chapter ${chapterId}`);
        }
        return submission.id;
    }

    async getChapterRequest(
        courseId: string,
        chapterId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "GET",
            `/api/courses/${courseId}/chapters/${chapterId}`,
            {},
            options,
        );
    }

    /** Not the JSON API: the lesson page, as HTML or, with `RSC: 1`, as its data. */
    async getLessonPageRequest(
        courseId: string,
        chapterId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("GET", `/learn/${courseId}/${chapterId}`, {}, options);
    }

    /** The chapter with its quiz answers, for the admin. */
    async getAdminChapterRequest(
        courseId: string,
        chapterId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "GET",
            `/api/admin/courses/${courseId}/chapters/${chapterId}`,
            {},
            options,
        );
    }

    /** Replaces the whole chapter: fields that are left out are reset. */
    async updateChapter(
        courseId: string,
        chapterId: string,
        data: Required<ChapterData>,
    ): Promise<void> {
        const response = await this.updateChapterRequest(
            courseId,
            chapterId,
            data,
        );
        await this.checkStatus(response, 200);
    }

    async updateChapterRequest(
        courseId: string,
        chapterId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "PATCH",
            `/api/courses/${courseId}/chapters/${chapterId}`,
            { data },
            options,
        );
    }

    async deleteChapterRequest(
        courseId: string,
        chapterId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "DELETE",
            `/api/courses/${courseId}/chapters/${chapterId}`,
            {},
            options,
        );
    }

    async reorderChaptersRequest(
        courseId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `/api/courses/${courseId}/chapters/reorder`,
            { data },
            options,
        );
    }

    /** Marks the chapter as read for the signed-in user, or undoes it. */
    async setProgress(
        courseId: string,
        chapterId: string,
        done: boolean,
    ): Promise<void> {
        const response = await this.setProgressRequest(courseId, chapterId, {
            done,
        });
        await this.checkStatus(response, 200);
    }

    /** `{done: true}` marks the chapter as read for the signed-in user. */
    async setProgressRequest(
        courseId: string,
        chapterId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `/api/courses/${courseId}/chapters/${chapterId}/progress`,
            { data },
            options,
        );
    }
}
