import { mergeTests } from "@playwright/test";
import type { ChapterData, ExerciseData } from "@api";
import { createCourseData, homeworkTask } from "@data";
import { test as apiTest, type Api } from "./api";
import { test as cleanupTest, type Cleanup } from "./cleanup";

export type Lesson = {
    courseId: string;
    chapterId: string;
};

export type EnrolledLesson<Exercises extends ExerciseData[]> = Lesson & {
    /** One per exercise, in the order they were passed in. */
    exerciseIds: { [Index in keyof Exercises]: string };
};

export type SubmittedLesson = Lesson & {
    submissionId: string;
};

type LessonFixtures = {
    /**
     * Creates a published course with one published chapter and the exercises, and enrols the test's new student,
     * the same one as `studentApi` and `signedInStudent`. The course is deleted after the test.
     */
    createEnrolledLesson: <Exercises extends ExerciseData[]>(
        ...exercises: Exercises
    ) => Promise<EnrolledLesson<Exercises>>;
    /** Like `createEnrolledLesson`, but the chapter has homework and no exercises. */
    createEnrolledHomeworkLesson: (homework?: string) => Promise<Lesson>;
    /** Like `createEnrolledHomeworkLesson`, and the student has sent the answer, which awaits review. */
    createSubmittedLesson: (answer: string) => Promise<SubmittedLesson>;
};

/** A published course with one published chapter, and the student enrolled. */
async function createLesson(
    adminApi: Api,
    studentApi: Api,
    cleanup: Cleanup,
    chapter: Partial<ChapterData> = {},
): Promise<Lesson> {
    const courseId = await adminApi.courses.createCourse(createCourseData());
    cleanup.addCourse(courseId);
    const chapterId = await adminApi.chapters.createChapter(courseId, {
        title: "Перший розділ",
        published: true,
        ...chapter,
    });
    await studentApi.enrolments.enrol(courseId);
    return { courseId, chapterId };
}

export const test = mergeTests(apiTest, cleanupTest).extend<LessonFixtures>({
    createEnrolledLesson: async ({ adminApi, studentApi, cleanup }, use) => {
        await use(
            async <Exercises extends ExerciseData[]>(
                ...exercises: Exercises
            ) => {
                const { courseId, chapterId } = await createLesson(
                    adminApi,
                    studentApi,
                    cleanup,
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

                return {
                    courseId,
                    chapterId,
                    exerciseIds:
                        exerciseIds as EnrolledLesson<Exercises>["exerciseIds"],
                };
            },
        );
    },

    createEnrolledHomeworkLesson: async (
        { adminApi, studentApi, cleanup },
        use,
    ) => {
        await use((homework = homeworkTask) =>
            createLesson(adminApi, studentApi, cleanup, { homework }),
        );
    },

    createSubmittedLesson: async (
        { createEnrolledHomeworkLesson, studentApi },
        use,
    ) => {
        await use(async (answer) => {
            const lesson = await createEnrolledHomeworkLesson();
            const { courseId, chapterId } = lesson;
            await studentApi.homework.submitHomework(
                courseId,
                chapterId,
                answer,
            );
            const submissionId = await studentApi.chapters.getSubmissionId(
                courseId,
                chapterId,
            );
            return { ...lesson, submissionId };
        });
    },
});
