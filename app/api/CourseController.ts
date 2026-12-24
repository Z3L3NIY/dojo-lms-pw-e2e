import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";

export class CourseController extends BaseController {
    async deleteCourseRequest(
        courseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("DELETE", `/api/courses/${courseId}`, {}, options);
    }
}
