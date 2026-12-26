import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";
import type { CourseData } from "./CourseController.types";

export class CourseController extends BaseController {
    /** Returns the new course's ID. */
    async createCourse(data: CourseData): Promise<string> {
        const response = await this.createCourseRequest(data);
        await this.checkStatus(response, 201);
        const { id } = (await response.json()) as { id: string };
        return id;
    }

    async createCourseRequest(
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("POST", "/api/courses", { data }, options);
    }

    async getAdminCoursesRequest(
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("GET", "/api/admin/courses", {}, options);
    }

    async deleteCourseRequest(
        courseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("DELETE", `/api/courses/${courseId}`, {}, options);
    }
}
