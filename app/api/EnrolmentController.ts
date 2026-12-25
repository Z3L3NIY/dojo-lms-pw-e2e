import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";

export class EnrolmentController extends BaseController {
    /** Enrols the signed-in user. */
    async enrol(courseId: string): Promise<void> {
        const response = await this.enrolRequest(courseId);
        await this.checkStatus(response, 200);
    }

    async enrolRequest(
        courseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `/api/courses/${courseId}/enroll`,
            {},
            options,
        );
    }
}
