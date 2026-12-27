import type { APIResponse } from "@playwright/test";
import type { AttachmentData } from "./AttachmentController.types";
import { BaseController, type RequestOptions } from "./BaseController";

export class AttachmentController extends BaseController {
    /** Returns the file's ID. Keep it: no endpoint lists files. */
    async uploadAttachment(
        courseId: string,
        file: AttachmentData,
    ): Promise<string> {
        const response = await this.uploadAttachmentRequest(courseId, { file });
        await this.checkStatus(response, 201);
        const { id } = (await response.json()) as { id: string };
        return id;
    }

    // Multipart, not JSON: Playwright sets the Content-Type with its boundary
    async uploadAttachmentRequest(
        courseId: string,
        fields: Record<string, AttachmentData | string>,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `/api/courses/${courseId}/attachments`,
            { multipart: fields },
            options,
        );
    }

    /**
     * An upload with a body of your own instead of Playwright's form: raw bytes, a string, JSON, or none.
     * The Content-Type is JSON unless `options` sets another, and there is none without a body.
     */
    async uploadAttachmentBodyRequest(
        courseId: string,
        body?: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `/api/courses/${courseId}/attachments`,
            { data: body },
            options,
        );
    }

    async downloadAttachmentRequest(
        courseId: string,
        fileId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "GET",
            `/api/courses/${courseId}/attachments/${fileId}`,
            {},
            options,
        );
    }

    async deleteAttachmentRequest(
        courseId: string,
        fileId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "DELETE",
            `/api/courses/${courseId}/attachments/${fileId}`,
            {},
            options,
        );
    }
}
