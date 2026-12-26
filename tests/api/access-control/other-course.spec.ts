// plan: specs/access-control.plan.md
import { createCourseData, messages } from "@data";
import { expect, test, type Api, type Cleanup } from "@fixtures";
import {
    chapterTitle,
    codeExercise,
    fileContent,
    firstAnswer,
    homeworkTask,
    quizExercise,
    revisionReview,
    secondAnswer,
    textFile,
} from "./access-control.data";

/** The IDs of two courses: A has one chapter, B a chapter with homework, two exercises and a file. */
type Courses = {
    a: string;
    chA: string;
    b: string;
    chB: string;
    quizB: string;
    codeB: string;
    fileB: string;
};

/** The course and chapter that a request's URL names. */
type Target = { courseId: string; chapterId: string };

async function createCourses(
    adminApi: Api,
    cleanup: Cleanup,
): Promise<Courses> {
    const a = await adminApi.courses.createCourse(createCourseData());
    cleanup.addCourse(a);
    const chA = await adminApi.chapters.createChapter(a, {
        title: chapterTitle,
        published: true,
    });
    const b = await adminApi.courses.createCourse(createCourseData());
    cleanup.addCourse(b);
    const chB = await adminApi.chapters.createChapter(b, {
        title: chapterTitle,
        homework: homeworkTask,
        published: true,
    });
    const quizB = await adminApi.exercises.createExercise(b, chB, quizExercise);
    const codeB = await adminApi.exercises.createExercise(b, chB, codeExercise);
    const fileB = await adminApi.attachments.uploadAttachment(b, textFile());
    return { a, chA, b, chB, quizB, codeB, fileB };
}

/** Everything of B that the admin's requests could change. */
async function readCourseB(
    adminApi: Api,
    studentApi: Api,
    { b, chB, fileB }: Courses,
) {
    const course = await adminApi.courses.getAdminCourseRequest(b);
    const chapter = await adminApi.chapters.getAdminChapterRequest(b, chB);
    const lesson = await studentApi.chapters.getChapterRequest(b, chB);
    const file = await adminApi.attachments.downloadAttachmentRequest(b, fileB);
    return {
        adminCourse: { status: course.status(), body: await course.json() },
        adminChapter: { status: chapter.status(), body: await chapter.json() },
        studentLesson: { status: lesson.status(), body: await lesson.json() },
        file: { status: file.status(), content: await file.text() },
    };
}

const throughACourse = ({ a, chB }: Courses): Target => ({
    courseId: a,
    chapterId: chB,
});
const throughAChapter = ({ a, chA }: Courses): Target => ({
    courseId: a,
    chapterId: chA,
});
const throughB = ({ b, chB }: Courses): Target => ({
    courseId: b,
    chapterId: chB,
});

test.describe("Resources of another course", () => {
    const studentCases = [
        {
            testId: "API-0780",
            title: "Another course's lesson isn't found",
            target: throughACourse,
            send: (api: Api, { courseId, chapterId }: Target) =>
                api.chapters.getChapterRequest(courseId, chapterId),
            error: messages.chapterNotFound,
        },
        {
            testId: "API-0781",
            title: "Another course's file can't be downloaded",
            target: throughACourse,
            send: (api: Api, { courseId }: Target, { fileB }: Courses) =>
                api.attachments.downloadAttachmentRequest(courseId, fileB),
            error: messages.fileNotFound,
        },
        {
            testId: "API-0782",
            title: "Another course's chapter can't be marked as read",
            target: throughACourse,
            send: (api: Api, { courseId, chapterId }: Target) =>
                api.chapters.setProgressRequest(courseId, chapterId, {
                    done: true,
                }),
            error: messages.chapterNotFound,
        },
        {
            testId: "API-0783",
            title: "Another course's chapter takes no attempt",
            target: throughACourse,
            send: (
                api: Api,
                { courseId, chapterId }: Target,
                { quizB }: Courses,
            ) =>
                api.exercises.attemptExerciseRequest(
                    courseId,
                    chapterId,
                    quizB,
                    { answer: 0 },
                ),
            error: messages.chapterNotFound,
        },
        {
            testId: "API-0784",
            title: "Another course's exercise takes no attempt",
            target: throughAChapter,
            send: (
                api: Api,
                { courseId, chapterId }: Target,
                { quizB }: Courses,
            ) =>
                api.exercises.attemptExerciseRequest(
                    courseId,
                    chapterId,
                    quizB,
                    { answer: 0 },
                ),
            error: messages.exerciseNotFound,
        },
        {
            testId: "API-0785",
            title: "Another course's chapter takes no homework",
            target: throughACourse,
            send: (api: Api, { courseId, chapterId }: Target) =>
                api.homework.submitHomeworkRequest(courseId, chapterId, {
                    content: secondAnswer,
                }),
            error: messages.chapterNotFound,
        },
    ];

    for (const row of studentCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@access-control"] },
            async ({ adminApi, studentApi, registeredStudent, cleanup }) => {
                const courses =
                    await test.step("Create courses A and B, and enrol the student in A", async () => {
                        const created = await createCourses(adminApi, cleanup);
                        await studentApi.enrolments.enrol(created.a);
                        return created;
                    });

                await test.step("Send the request from the table as the student", async () => {
                    const response = await row.send(
                        studentApi,
                        row.target(courses),
                        courses,
                    );
                    expect(response.status()).toBe(404);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("The admin adds the student to B, and the student reads the lesson", async () => {
                    await adminApi.enrolments.addStudent(
                        courses.b,
                        registeredStudent.email,
                    );
                    const lesson = await studentApi.chapters.getChapter(
                        courses.b,
                        courses.chB,
                    );
                    expect(lesson.read).toBe(false);
                    expect(lesson.submission).toBeNull();
                    expect(lesson.exercises).toMatchObject([
                        { id: courses.quizB, passed: 0, saved_answer: "" },
                        { id: courses.codeB, passed: 0, saved_answer: "" },
                    ]);
                });

                await test.step("Send the request through B as the student", async () => {
                    const response = await row.send(
                        studentApi,
                        throughB(courses),
                        courses,
                    );
                    expect(response.status()).toBe(200);
                });
            },
        );
    }

    /** IDs for the rows that need a submission as well. */
    type CoursesWithSubmission = Courses & { submissionB: string };

    const adminCases = [
        {
            testId: "API-0786",
            title: "Admin read finds no chapter of another course",
            target: throughACourse,
            send: (api: Api, { courseId, chapterId }: Target) =>
                api.chapters.getAdminChapterRequest(courseId, chapterId),
            error: messages.chapterNotFound,
            success: 200,
        },
        {
            testId: "API-0787",
            title: "Another course's chapter can't be updated",
            target: throughACourse,
            send: (api: Api, { courseId, chapterId }: Target) =>
                api.chapters.updateChapterRequest(courseId, chapterId, {
                    title: "Змінений розділ",
                    notes: "Changed",
                    video_url: "",
                    homework: homeworkTask,
                    published: true,
                }),
            error: messages.chapterNotFound,
            success: 200,
        },
        {
            testId: "API-0788",
            title: "Another course's chapter can't be deleted",
            target: throughACourse,
            send: (api: Api, { courseId, chapterId }: Target) =>
                api.chapters.deleteChapterRequest(courseId, chapterId),
            error: messages.chapterNotFound,
            success: 200,
        },
        {
            testId: "API-0789",
            title: "Another course's chapter gets no exercise",
            target: throughACourse,
            send: (api: Api, { courseId, chapterId }: Target) =>
                api.exercises.createExerciseRequest(courseId, chapterId, {
                    title: "Нова вправа",
                    kind: "QUIZ",
                    prompt: "?",
                    options: ["1", "2"],
                    answer: 0,
                }),
            error: messages.chapterNotFound,
            success: 201,
        },
        {
            testId: "API-0790",
            title: "Another course's exercise can't be updated",
            target: throughAChapter,
            send: (
                api: Api,
                { courseId, chapterId }: Target,
                { quizB }: Courses,
            ) =>
                api.exercises.updateExerciseRequest(
                    courseId,
                    chapterId,
                    quizB,
                    {
                        title: "Змінений квіз",
                        kind: "QUIZ",
                        prompt: "?",
                        options: ["1", "2"],
                        answer: 1,
                    },
                ),
            error: messages.exerciseNotFound,
            success: 200,
        },
        {
            testId: "API-0791",
            title: "Another course's exercise can't be deleted",
            target: throughAChapter,
            send: (
                api: Api,
                { courseId, chapterId }: Target,
                { quizB }: Courses,
            ) =>
                api.exercises.deleteExerciseRequest(courseId, chapterId, quizB),
            error: messages.exerciseNotFound,
            success: 200,
        },
        {
            testId: "API-0792",
            title: "Another course's exercises can't be reordered",
            target: throughACourse,
            send: (
                api: Api,
                { courseId, chapterId }: Target,
                { quizB, codeB }: Courses,
            ) =>
                api.exercises.reorderExercisesRequest(courseId, chapterId, {
                    ids: [codeB, quizB],
                }),
            error: messages.chapterNotFound,
            success: 200,
        },
        {
            testId: "API-0793",
            title: "Another course's file can't be deleted",
            target: throughACourse,
            send: (api: Api, { courseId }: Target, { fileB }: Courses) =>
                api.attachments.deleteAttachmentRequest(courseId, fileB),
            error: messages.fileNotFound,
            success: 200,
        },
        {
            testId: "API-0794",
            title: "Another course's homework can't be reviewed",
            target: throughACourse,
            send: (
                api: Api,
                { courseId }: Target,
                { submissionB }: CoursesWithSubmission,
            ) =>
                api.homework.reviewHomeworkRequest(courseId, submissionB, {
                    status: "ACCEPTED",
                    feedback: "",
                }),
            error: messages.submissionNotFound,
            success: 200,
        },
    ];

    for (const row of adminCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@access-control"] },
            async ({ adminApi, studentApi, cleanup }) => {
                const courses =
                    await test.step("Create courses A and B, with a returned homework in B", async () => {
                        const created = await createCourses(adminApi, cleanup);
                        const { b, chB } = created;
                        await studentApi.enrolments.enrol(b);
                        await studentApi.homework.submitHomework(
                            b,
                            chB,
                            firstAnswer,
                        );
                        const lesson = await studentApi.chapters.getChapter(
                            b,
                            chB,
                        );
                        const submissionB = String(lesson.submission?.id);
                        await adminApi.homework.reviewHomework(
                            b,
                            submissionB,
                            revisionReview,
                        );
                        return { ...created, submissionB };
                    });

                const before =
                    await test.step("Read the state of B", async () => {
                        const state = await readCourseB(
                            adminApi,
                            studentApi,
                            courses,
                        );
                        expect(state).toMatchObject({
                            adminCourse: { status: 200 },
                            adminChapter: { status: 200 },
                            studentLesson: {
                                status: 200,
                                body: { submission: { status: "REVISION" } },
                            },
                            file: { status: 200, content: fileContent },
                        });
                        return state;
                    });

                await test.step("Send the request from the table as the admin", async () => {
                    const response = await row.send(
                        adminApi,
                        row.target(courses),
                        courses,
                    );
                    expect(response.status()).toBe(404);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Read the state of B again", async () => {
                    const after = await readCourseB(
                        adminApi,
                        studentApi,
                        courses,
                    );
                    expect(after).toEqual(before);
                });

                await test.step("Send the request through B as the admin", async () => {
                    const response = await row.send(
                        adminApi,
                        throughB(courses),
                        courses,
                    );
                    expect(response.status()).toBe(row.success);
                });
            },
        );
    }

    test(
        "[API-0795] Reordering rejects a chapter or exercise of another course",
        { tag: ["@api", "@access-control"] },
        async ({ adminApi, cleanup }) => {
            const courses =
                await test.step("Create courses A and B, with a quiz in A", async () => {
                    const created = await createCourses(adminApi, cleanup);
                    const quizA = await adminApi.exercises.createExercise(
                        created.a,
                        created.chA,
                        quizExercise,
                    );
                    return { ...created, quizA };
                });

            const { a, chA, chB, quizA, quizB } = courses;

            const readCourseA = async () => {
                const course = await adminApi.courses.getAdminCourseRequest(a);
                const chapter = await adminApi.chapters.getAdminChapterRequest(
                    a,
                    chA,
                );
                return {
                    course: {
                        status: course.status(),
                        body: await course.json(),
                    },
                    chapter: {
                        status: chapter.status(),
                        body: await chapter.json(),
                    },
                };
            };

            const before =
                await test.step("Read course A and its chapter as the admin", async () => {
                    const state = await readCourseA();
                    expect(state).toMatchObject({
                        course: { status: 200 },
                        chapter: { status: 200 },
                    });
                    return state;
                });

            await test.step("Reorder A's chapters with B's chapter", async () => {
                const response = await adminApi.chapters.reorderChaptersRequest(
                    a,
                    { ids: [chB] },
                );
                expect(response.status()).toBe(400);
                expect(await response.json()).toEqual({
                    error: messages.incompleteOrder,
                });
            });

            await test.step("Reorder A's exercises with B's quiz", async () => {
                const response =
                    await adminApi.exercises.reorderExercisesRequest(a, chA, {
                        ids: [quizB],
                    });
                expect(response.status()).toBe(400);
                expect(await response.json()).toEqual({
                    error: messages.incompleteOrder,
                });
            });

            await test.step("Read both A responses again", async () => {
                expect(await readCourseA()).toEqual(before);
            });

            await test.step("Send both requests again with A's own IDs", async () => {
                const chapters = await adminApi.chapters.reorderChaptersRequest(
                    a,
                    { ids: [chA] },
                );
                const exercises =
                    await adminApi.exercises.reorderExercisesRequest(a, chA, {
                        ids: [quizA],
                    });
                expect(chapters.status()).toBe(200);
                expect(exercises.status()).toBe(200);
            });
        },
    );
});
