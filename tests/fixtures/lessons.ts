import { mergeTests } from "@playwright/test";
import type { ExerciseData } from "@api";
import { createCourseData } from "@data";
import { test as apiTest } from "./api";
import { test as cleanupTest } from "./cleanup";

export type EnrolledLesson<Exercises extends ExerciseData[]> = {
    courseId: string;
    chapterId: string;
    /** One per exercise, in the order they were passed in. */
    exerciseIds: { [Index in keyof Exercises]: string };
};

type LessonFixtures = {
    /**
     * Creates a published course with one published chapter and the exercises, and enrols the test's new student,
     * the same one as `studentApi` and `signedInStudent`. The course is deleted after the test.
     */
    createEnrolledLesson: <Exercises extends ExerciseData[]>(
        ...exercises: Exercises
    ) => Promise<EnrolledLesson<Exercises>>;
};

export const test = mergeTests(apiTest, cleanupTest).extend<LessonFixtures>({
    createEnrolledLesson: async ({ adminApi, studentApi, cleanup }, use) => {
        await use(
            async <Exercises extends ExerciseData[]>(
                ...exercises: Exercises
            ) => {
                const courseId =
                    await adminApi.courses.createCourse(createCourseData());
                cleanup.addCourse(courseId);
                const chapterId = await adminApi.chapters.createChapter(
                    courseId,
                    {
                        title: "Перший розділ",
                        published: true,
                    },
                );

                const exerciseIds: string[] = [];
                // One by one: the lesson lists the exercises in the order of creation
                for (const exercise of exercises) {
                    exerciseIds.push(
                        await adminApi.exercises.createExercise(
                            courseId,
                            chapterId,
                            exercise,
                        ),
                    );
                }

                await studentApi.enrolments.enrol(courseId);
                return {
                    courseId,
                    chapterId,
                    exerciseIds:
                        exerciseIds as EnrolledLesson<Exercises>["exerciseIds"],
                };
            },
        );
    },
});
