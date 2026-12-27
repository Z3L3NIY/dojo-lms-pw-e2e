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

    /** The enrolment with a body of your own: the app doesn't read one. */
    async enrolBodyRequest(
        courseId: string,
        body: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `/api/courses/${courseId}/enroll`,
            { data: body },
            options,
        );
    }

    /** The admin adds a registered user to the course. */
    async addStudent(courseId: string, email: string): Promise<void> {
        const response = await this.addStudentRequest(courseId, { email });
        await this.checkStatus(response, 200);
    }

    async addStudentRequest(
        courseId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `/api/courses/${courseId}/students`,
            { data },
            options,
        );
    }

    /** The admin takes a registered user out of the course. */
    async removeStudent(courseId: string, email: string): Promise<void> {
        const response = await this.removeStudentRequest(courseId, { email });
        await this.checkStatus(response, 200);
    }

    async removeStudentRequest(
        courseId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "DELETE",
            `/api/courses/${courseId}/students`,
            { data },
            options,
        );
    }
}
