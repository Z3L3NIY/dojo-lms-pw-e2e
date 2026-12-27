import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";
import type {
    CatalogQuery,
    CourseData,
    CourseDetails,
} from "./CourseController.types";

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

    /** The public list of published courses. A string is the search text. */
    async getCoursesRequest(
        query: string | CatalogQuery,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        const params = new URLSearchParams(
            typeof query === "string" ? [["q", query]] : query,
        );
        return this.send("GET", "/api/courses", { params }, options);
    }

    /** Not the JSON API: the HTML document of the catalog page. */
    async getCatalogPageHtmlRequest(
        query: CatalogQuery,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        const params = new URLSearchParams(query);
        return this.send("GET", "/courses", { params }, options);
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

    /** The course with its drafts, for the admin. */
    async getAdminCourseRequest(
        courseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("GET", `/api/admin/courses/${courseId}`, {}, options);
    }

    /** Not the JSON API: the HTML document of the admin's course page. */
    async getAdminCoursePageHtmlRequest(
        courseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("GET", `/admin/courses/${courseId}`, {}, options);
    }

    /** Replaces all course fields: one that is left out is reset. */
    async updateCourse(
        courseId: string,
        data: Required<CourseData>,
    ): Promise<void> {
        const response = await this.updateCourseRequest(courseId, data);
        await this.checkStatus(response, 200);
    }

    async updateCourseRequest(
        courseId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "PATCH",
            `/api/courses/${courseId}`,
            { data },
            options,
        );
    }

    async deleteCourseRequest(
        courseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("DELETE", `/api/courses/${courseId}`, {}, options);
    }
}
