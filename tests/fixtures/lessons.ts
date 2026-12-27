import { mergeTests } from "@playwright/test";
import type {
    AttachmentData,
    ChapterData,
    CourseData,
    ExerciseData,
} from "@api";
import {
    createCategory,
    createCourseData,
    homeworkTask,
    textFile,
} from "@data";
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
    /** All fields as they were sent, for updates. */
    data: Required<CourseData>;
    /** One per chapter, in the course's order. */
    chapters: { [Index in keyof Chapters]: CreatedChapter };
};

export type EnrolledLesson<Exercises extends ExerciseData[]> = Lesson & {
    /** One per exercise, in the order they were passed in. */
    exerciseIds: { [Index in keyof Exercises]: string };
};

export type FileLesson<Files extends AttachmentData[]> = Lesson & {
    /** One per file, in the order they were passed in. */
    fileIds: { [Index in keyof Files]: string };
};

export type SubmittedLesson = Lesson & {
    submissionId: string;
};

/** A course with the file `notes.txt` and the student's homework in its first chapter. */
export type CourseWithWork<Chapters extends ChapterSetup[]> =
    CreatedCourse<Chapters> & {
        fileId: string;
        submissionId: string;
    };

/** A published course and a draft one whose title starts with the published title. */
export type CourseWithDraftTwin = {
    published: CreatedCourse<[]>;
    /** Titled `<title> чернетка`, with one published chapter. */
    draft: CreatedCourse<[ChapterSetup]>;
};

export type CreateCourseWithWork = <Chapters extends ChapterSetup[]>(
    answer: string,
    ...chapters: Chapters
) => Promise<CourseWithWork<Chapters>>;

type LessonFixtures = {
    /** Creates a published and a draft course, each with a category of its own. They're deleted after the test. */
    createCourseWithDraftTwin: () => Promise<CourseWithDraftTwin>;
    /** Publishes or unpublishes a created course, as the admin. Its other fields stay. */
    setCoursePublished: (
        course: Pick<CreatedCourse<[]>, "courseId" | "data">,
        published: boolean,
    ) => Promise<void>;
    /** Creates a published course with the chapters, in this order. Nobody is enrolled. It's deleted after the test. */
    createCourse: <Chapters extends ChapterSetup[]>(
        ...chapters: Chapters
    ) => Promise<CreatedCourse<Chapters>>;
    /** Like `createCourse`, with course fields of your own, such as a draft or a category. */
    createCustomCourse: <Chapters extends ChapterSetup[]>(
        fields: Partial<CourseData>,
        ...chapters: Chapters
    ) => Promise<CreatedCourse<Chapters>>;
    /** Like `createCourse`, and the test's new student is enrolled. */
    createEnrolledCourse: <Chapters extends ChapterSetup[]>(
        ...chapters: Chapters
    ) => Promise<CreatedCourse<Chapters>>;
    /**
     * Like `createEnrolledCourse`, and the admin has uploaded `notes.txt`, and the student has sent the answer in
     * the first chapter, which must have homework.
     */
    createCourseWithWork: CreateCourseWithWork;
    /**
     * Creates a published course with one published chapter and the exercises, and enrols the test's new student,
     * the same one as `studentApi` and `signedInStudent`. The course is deleted after the test.
     */
    createEnrolledLesson: <Exercises extends ExerciseData[]>(
        ...exercises: Exercises
    ) => Promise<EnrolledLesson<Exercises>>;
    /**
     * Like `createEnrolledLesson`, but the chapter has no exercises, and the admin has uploaded the files to the course,
     * in this order.
     */
    createEnrolledFileLesson: <Files extends AttachmentData[]>(
        ...files: Files
    ) => Promise<FileLesson<Files>>;
    /** Like `createEnrolledLesson`, but the chapter has homework and no exercises. */
    createEnrolledHomeworkLesson: (homework?: string) => Promise<Lesson>;
    /** Like `createEnrolledHomeworkLesson`, and the student has sent the answer, which awaits review. */
    createSubmittedLesson: (answer: string) => Promise<SubmittedLesson>;
    /** Like `createSubmittedLesson`, and then the admin revokes the student's access. */
    createRevokedSubmittedLesson: (answer: string) => Promise<SubmittedLesson>;
};

async function buildCourse<Chapters extends ChapterSetup[]>(
    adminApi: Api,
    cleanup: Cleanup,
    chapters: Chapters,
    overrides: Partial<CourseData> = {},
): Promise<CreatedCourse<Chapters>> {
    const course = createCourseData(overrides);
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
        data: course,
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
    createCourseWithDraftTwin: async ({ adminApi, cleanup }, use) => {
        await use(async () => {
            const { title } = createCourseData();
            const published = await buildCourse<[]>(adminApi, cleanup, [], {
                title,
                category: createCategory(),
            });
            const draft = await buildCourse<[ChapterSetup]>(
                adminApi,
                cleanup,
                [{}],
                {
                    title: `${title} чернетка`,
                    category: createCategory(),
                    published: false,
                },
            );
            return { published, draft };
        });
    },

    setCoursePublished: async ({ adminApi }, use) => {
        await use(({ courseId, data }, published) =>
            adminApi.courses.updateCourse(courseId, { ...data, published }),
        );
    },

    createCourse: async ({ adminApi, cleanup }, use) => {
        await use((...chapters) => buildCourse(adminApi, cleanup, chapters));
    },

    createCustomCourse: async ({ adminApi, cleanup }, use) => {
        await use((fields, ...chapters) =>
            buildCourse(adminApi, cleanup, chapters, fields),
        );
    },

    createEnrolledCourse: async ({ adminApi, studentApi, cleanup }, use) => {
        await use((...chapters) =>
            buildEnrolledCourse(adminApi, studentApi, cleanup, chapters),
        );
    },

    createCourseWithWork: async (
        { createEnrolledCourse, adminApi, studentApi },
        use,
    ) => {
        await use(async (answer, ...chapters) => {
            const course = await createEnrolledCourse(...chapters);
            const { courseId } = course;
            const [{ chapterId }] = course.chapters as [CreatedChapter];
            const fileId = await adminApi.attachments.uploadAttachment(
                courseId,
                textFile("notes.txt"),
            );
            await studentApi.homework.submitHomework(
                courseId,
                chapterId,
                answer,
            );
            const submissionId = await studentApi.chapters.getSubmissionId(
                courseId,
                chapterId,
            );
            return { ...course, fileId, submissionId };
        });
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

    createEnrolledFileLesson: async (
        { adminApi, studentApi, cleanup },
        use,
    ) => {
        await use(async <Files extends AttachmentData[]>(...files: Files) => {
            const { courseId, chapterId } = await createLesson(
                adminApi,
                studentApi,
                cleanup,
                {},
            );
            const fileIds: string[] = [];
            // One by one: the upload order is part of some tests
            for (const file of files) {
                fileIds.push(
                    await adminApi.attachments.uploadAttachment(courseId, file),
                );
            }

            return {
                courseId,
                chapterId,
                fileIds: fileIds as FileLesson<Files>["fileIds"],
            };
        });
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

    createRevokedSubmittedLesson: async (
        { createSubmittedLesson, adminApi, registeredStudent },
        use,
    ) => {
        await use(async (answer) => {
            const lesson = await createSubmittedLesson(answer);
            await adminApi.enrolments.removeStudent(
                lesson.courseId,
                registeredStudent.email,
            );
            return lesson;
        });
    },
});
