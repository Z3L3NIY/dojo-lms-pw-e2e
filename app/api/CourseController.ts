import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";
import type { CourseData, CourseDetails } from "./CourseController.types";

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

    async getCourse(courseId: string): Promise<CourseDetails> {
        const response = await this.getCourseRequest(courseId);
        await this.checkStatus(response, 200);
        return (await response.json()) as CourseDetails;
    }

    /** The public details of a published course. */
    async getCourseRequest(
        courseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("GET", `/api/courses/${courseId}`, {}, options);
    }

    /** Not the JSON API: the HTML document of the public course page. */
    async getCoursePageHtmlRequest(
        courseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("GET", `/courses/${courseId}`, {}, options);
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
