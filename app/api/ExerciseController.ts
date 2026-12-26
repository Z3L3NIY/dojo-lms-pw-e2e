import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";
import type { AttemptData, ExerciseData } from "./ExerciseController.types";

export class ExerciseController extends BaseController {
    /** Adds the exercise as the chapter's last one and returns its ID. */
    async createExercise(
        courseId: string,
        chapterId: string,
        data: ExerciseData,
    ): Promise<string> {
        const response = await this.createExerciseRequest(
            courseId,
            chapterId,
            data,
        );
        await this.checkStatus(response, 201);
        const { id } = (await response.json()) as { id: string };
        return id;
    }

    async createExerciseRequest(
        courseId: string,
        chapterId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            this.exercisesUrl(courseId, chapterId),
            { data },
            options,
        );
    }

    async updateExerciseRequest(
        courseId: string,
        chapterId: string,
        exerciseId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "PATCH",
            `${this.exercisesUrl(courseId, chapterId)}/${exerciseId}`,
            { data },
            options,
        );
    }

    async deleteExerciseRequest(
        courseId: string,
        chapterId: string,
        exerciseId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "DELETE",
            `${this.exercisesUrl(courseId, chapterId)}/${exerciseId}`,
            {},
            options,
        );
    }

    async reorderExercisesRequest(
        courseId: string,
        chapterId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `${this.exercisesUrl(courseId, chapterId)}/reorder`,
            { data },
            options,
        );
    }

    /** Sends the signed-in user's attempt and returns whether it passed. */
    async attemptExercise(
        courseId: string,
        chapterId: string,
        exerciseId: string,
        data: AttemptData,
    ): Promise<boolean> {
        const response = await this.attemptExerciseRequest(
            courseId,
            chapterId,
            exerciseId,
            data,
        );
        await this.checkStatus(response, 200);
        const { passed } = (await response.json()) as { passed: boolean };
        return passed;
    }

    /** A quiz takes `{answer}`, a code exercise `{code, passed}`. */
    async attemptExerciseRequest(
        courseId: string,
        chapterId: string,
        exerciseId: string,
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(
            "POST",
            `${this.exercisesUrl(courseId, chapterId)}/${exerciseId}/attempt`,
            { data },
            options,
        );
    }

    private exercisesUrl(courseId: string, chapterId: string): string {
        return `/api/courses/${courseId}/chapters/${chapterId}/exercises`;
    }
}
