import { mergeTests } from "@playwright/test";
import type { ChapterData, ExerciseData } from "@api";
import { createCourseData, homeworkTask } from "@data";
import { test as apiTest, type Api } from "./api";
import { test as cleanupTest, type Cleanup } from "./cleanup";

export type Lesson = {
    courseId: string;
    chapterId: string;
};

/** A chapter to create: published and titled `Перший розділ` unless said otherwise. */
export type ChapterSetup = Partial<ChapterData> & {
    exercises?: ExerciseData[];
};

export type CreatedChapter = Lesson & {
    title: string;
    /** In the order they were passed in. */
    exercises: (ExerciseData & { id: string })[];
};

export type CreatedCourse<Chapters extends ChapterSetup[]> = {
    courseId: string;
    title: string;
    /** One per chapter, in the course's order. */
    chapters: { [Index in keyof Chapters]: CreatedChapter };
};

export type EnrolledLesson<Exercises extends ExerciseData[]> = Lesson & {
    /** One per exercise, in the order they were passed in. */
    exerciseIds: { [Index in keyof Exercises]: string };
};

export type SubmittedLesson = Lesson & {
    submissionId: string;
};

type LessonFixtures = {
    /** Creates a published course with the chapters, in this order. Nobody is enrolled. It's deleted after the test. */
    createCourse: <Chapters extends ChapterSetup[]>(
        ...chapters: Chapters
    ) => Promise<CreatedCourse<Chapters>>;
    /** Like `createCourse`, and the test's new student is enrolled. */
    createEnrolledCourse: <Chapters extends ChapterSetup[]>(
        ...chapters: Chapters
    ) => Promise<CreatedCourse<Chapters>>;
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

async function buildCourse<Chapters extends ChapterSetup[]>(
    adminApi: Api,
    cleanup: Cleanup,
    chapters: Chapters,
): Promise<CreatedCourse<Chapters>> {
    const course = createCourseData();
    const courseId = await adminApi.courses.createCourse(course);
    cleanup.addCourse(courseId);

    const created: CreatedChapter[] = [];
    // One by one: the course and the lesson keep the order of creation
    for (const { exercises = [], ...chapter } of chapters) {
        const data = { title: "Перший розділ", published: true, ...chapter };
        const chapterId = await adminApi.chapters.createChapter(courseId, data);
        const createdExercises: CreatedChapter["exercises"] = [];
        for (const exercise of exercises) {
            const id = await adminApi.exercises.createExercise(
                courseId,
                chapterId,
                exercise,
            );
            createdExercises.push({ ...exercise, id });
        }
        created.push({
            courseId,
            chapterId,
            title: data.title,
            exercises: createdExercises,
        });
    }

    return {
        courseId,
        title: course.title,
        chapters: created as CreatedCourse<Chapters>["chapters"],
    };
}

/** `buildCourse`, with the student enrolled. */
async function buildEnrolledCourse<Chapters extends ChapterSetup[]>(
    adminApi: Api,
    studentApi: Api,
    cleanup: Cleanup,
    chapters: Chapters,
): Promise<CreatedCourse<Chapters>> {
    const course = await buildCourse(adminApi, cleanup, chapters);
    await studentApi.enrolments.enrol(course.courseId);
    return course;
}

/** A published course with one published chapter, and the student enrolled. */
async function createLesson(
    adminApi: Api,
    studentApi: Api,
    cleanup: Cleanup,
    chapter: ChapterSetup,
): Promise<CreatedChapter> {
    const {
        chapters: [created],
    } = await buildEnrolledCourse<[ChapterSetup]>(
        adminApi,
        studentApi,
        cleanup,
        [chapter],
    );
    return created;
}

export const test = mergeTests(apiTest, cleanupTest).extend<LessonFixtures>({
    createCourse: async ({ adminApi, cleanup }, use) => {
        await use((...chapters) => buildCourse(adminApi, cleanup, chapters));
    },

    createEnrolledCourse: async ({ adminApi, studentApi, cleanup }, use) => {
        await use((...chapters) =>
            buildEnrolledCourse(adminApi, studentApi, cleanup, chapters),
        );
    },

    createEnrolledLesson: async ({ adminApi, studentApi, cleanup }, use) => {
        await use(
            async <Exercises extends ExerciseData[]>(
                ...exercises: Exercises
            ) => {
                const {
                    courseId,
                    chapterId,
                    exercises: created,
                } = await createLesson(adminApi, studentApi, cleanup, {
                    exercises,
                });

                return {
                    courseId,
                    chapterId,
                    exerciseIds: created.map(
                        ({ id }) => id,
                    ) as EnrolledLesson<Exercises>["exerciseIds"],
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
