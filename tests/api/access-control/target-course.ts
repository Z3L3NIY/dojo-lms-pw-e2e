// The course that endpoint-access.spec.ts sends its requests about, and what they could change in it
import { createCourseData, createStudentCredentials } from "@data";
import type { Api, Cleanup } from "@fixtures";
import {
    chapterTitle,
    codeExercise,
    firstAnswer,
    homeworkTask,
    quizExercise,
    revisionReview,
    textFile,
} from "./access-control.data";

export type TargetCourse = {
    courseId: string;
    chapterId: string;
    secondChapterId: string;
    quizId: string;
    codeId: string;
    fileId: string;
    fileName: string;
    /** Enrolled, with a returned homework in the first chapter. */
    learnerApi: Api;
    learnerId: string;
    learnerEmail: string;
    submissionId: string;
    /** A new student who never enrols. */
    outsiderEmail: string;
    /** Unique values that only a request may bring into the app. */
    newTitle: string;
    newFileName: string;
};

export async function createTargetCourse(
    {
        adminApi,
        learnerApi,
        outsiderEmail,
    }: { adminApi: Api; learnerApi: Api; outsiderEmail: string },
    cleanup: Cleanup,
): Promise<TargetCourse> {
    const courseId = await adminApi.courses.createCourse(createCourseData());
    cleanup.addCourse(courseId);
    const chapterId = await adminApi.chapters.createChapter(courseId, {
        title: chapterTitle,
        notes: "Notes",
        homework: homeworkTask,
        published: true,
    });
    const secondChapterId = await adminApi.chapters.createChapter(courseId, {
        title: "Другий розділ",
        published: true,
    });
    const quizId = await adminApi.exercises.createExercise(
        courseId,
        chapterId,
        quizExercise,
    );
    const codeId = await adminApi.exercises.createExercise(
        courseId,
        chapterId,
        codeExercise,
    );
    const fileName = `material-${crypto.randomUUID()}.txt`;
    const fileId = await adminApi.attachments.uploadAttachment(
        courseId,
        textFile(fileName),
    );

    const learner = createStudentCredentials();
    const { id: learnerId } = await learnerApi.users.signUp(learner);
    cleanup.addUser(learnerId);
    await learnerApi.enrolments.enrol(courseId);
    await learnerApi.homework.submitHomework(courseId, chapterId, firstAnswer);
    const lesson = await learnerApi.chapters.getChapter(courseId, chapterId);
    const submissionId = String(lesson.submission?.id);
    await adminApi.homework.reviewHomework(
        courseId,
        submissionId,
        revisionReview,
    );

    return {
        courseId,
        chapterId,
        secondChapterId,
        quizId,
        codeId,
        fileId,
        fileName,
        learnerApi,
        learnerId,
        learnerEmail: learner.email,
        submissionId,
        outsiderEmail,
        newTitle: `QA Rejected ${crypto.randomUUID()}`,
        newFileName: `rejected-${crypto.randomUUID()}.txt`,
    };
}

/** Everything that a rejected request could have changed. */
export async function readCourseState(
    { adminApi, outsiderApi }: { adminApi: Api; outsiderApi: Api },
    target: TargetCourse,
) {
    const { courseId, chapterId, fileId } = target;
    const [
        adminCourse,
        adminChapter,
        learnerLesson,
        outsiderCourse,
        file,
        adminPage,
        adminCourses,
    ] = await Promise.all([
        adminApi.courses.getAdminCourseRequest(courseId),
        adminApi.chapters.getAdminChapterRequest(courseId, chapterId),
        target.learnerApi.chapters.getChapterRequest(courseId, chapterId),
        outsiderApi.courses.getCourseRequest(courseId),
        adminApi.attachments.downloadAttachmentRequest(courseId, fileId),
        adminApi.courses.getAdminCoursePageHtmlRequest(courseId),
        adminApi.courses.getAdminCoursesRequest(),
    ]);
    const html = await adminPage.text();
    const courses = (await adminCourses.json()) as { title: string }[];

    return {
        adminCourse: {
            status: adminCourse.status(),
            body: await adminCourse.json(),
        },
        adminChapter: {
            status: adminChapter.status(),
            body: await adminChapter.json(),
        },
        learnerLesson: {
            status: learnerLesson.status(),
            body: await learnerLesson.json(),
        },
        outsiderCourse: {
            status: outsiderCourse.status(),
            enrolled: ((await outsiderCourse.json()) as { enrolled?: boolean })
                .enrolled,
        },
        file: { status: file.status(), content: await file.text() },
        // No endpoint lists files: the admin's page does
        adminPage: {
            status: adminPage.status(),
            listsFile: html.includes(target.fileName),
            listsNewFile: html.includes(target.newFileName),
        },
        // Only the count of matches: other tests add and delete courses meanwhile
        adminCourses: {
            status: adminCourses.status(),
            withNewTitle: courses.filter(
                ({ title }) => title === target.newTitle,
            ).length,
        },
    };
}
