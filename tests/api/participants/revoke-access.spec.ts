// plan: specs/participants.plan.md
import {
    answerBeforeRevoke,
    homeworkTask,
    messages,
    quizExercise,
    textFile,
} from "@data";
import { expect, test, type Api } from "@fixtures";
import type { APIResponse } from "@playwright/test";
import { expectError, expectOk } from "./responses";

/** The quiz of the chapter, with the first option as the right answer. */
const quiz = { ...quizExercise, answer: 0 };
const chapterSetup = { homework: homeworkTask, exercises: [quiz] };

/** What a removed student's way back needs. */
type Return = {
    adminApi: Api;
    studentApi: Api;
    courseId: string;
    /** The student's e-mail. */
    email: string;
};

const expectEnrolFirst = (response: APIResponse): Promise<void> =>
    expectError(response, 403, messages.enrolFirst);

test.describe("Revoked access through the API", () => {
    test(
        "[API-1401] Revoking closes the lesson, progress, attempts, homework and files at once",
        { tag: ["@api", "@participants"] },
        async ({
            createEnrolledCourse,
            adminApi,
            studentApi,
            registeredStudent,
        }) => {
            const { courseId, chapterId, quizId, fileId } =
                await test.step("Create a course with a file and enrol the student", async () => {
                    const course = await createEnrolledCourse(chapterSetup);
                    const [{ chapterId, exercises }] = course.chapters;
                    const [quizId = ""] = exercises.map(({ id }) => id);
                    const fileId = await adminApi.attachments.uploadAttachment(
                        course.courseId,
                        textFile(),
                    );
                    return {
                        courseId: course.courseId,
                        chapterId,
                        quizId,
                        fileId,
                    };
                });

            const readChapter = () =>
                studentApi.chapters.getChapterRequest(courseId, chapterId);
            const download = () =>
                studentApi.attachments.downloadAttachmentRequest(
                    courseId,
                    fileId,
                );

            await test.step("Read the chapter and download the file as the student", async () => {
                expect((await readChapter()).status()).toBe(200);
                expect((await download()).status()).toBe(200);
            });

            await test.step("Revoke the access as the admin", async () => {
                await expectOk(
                    await adminApi.enrolments.removeStudentRequest(courseId, {
                        email: registeredStudent.email,
                    }),
                );
            });

            const closed = [
                { name: "Read the chapter", send: readChapter },
                {
                    name: "Mark the chapter as read",
                    send: () =>
                        studentApi.chapters.setProgressRequest(
                            courseId,
                            chapterId,
                            { done: true },
                        ),
                },
                {
                    name: "Answer the quiz",
                    send: () =>
                        studentApi.exercises.attemptExerciseRequest(
                            courseId,
                            chapterId,
                            quizId,
                            { answer: 0 },
                        ),
                },
                {
                    name: "Send homework",
                    send: () =>
                        studentApi.homework.submitHomeworkRequest(
                            courseId,
                            chapterId,
                            { content: "Відповідь" },
                        ),
                },
                { name: "Download the file", send: download },
            ];
            for (const { name, send } of closed) {
                await test.step(name, async () => {
                    await expectEnrolFirst(await send());
                });
            }
        },
    );

    const returnCases = [
        {
            testId: "API-1402",
            title: "Student who enrols again finds the old work",
            comeBack: ({ studentApi, courseId }: Return) =>
                studentApi.enrolments.enrolRequest(courseId),
        },
        {
            testId: "API-1403",
            title: "Student whom the admin adds back finds the old work",
            comeBack: ({ adminApi, courseId, email }: Return) =>
                adminApi.enrolments.addStudentRequest(courseId, { email }),
        },
    ];

    for (const row of returnCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@participants"] },
            async ({
                createEnrolledCourse,
                doChapterWork,
                adminApi,
                studentApi,
                registeredStudent,
            }) => {
                const { courseId, chapterId, quizId } =
                    await test.step("Do the chapter's work and revoke the access", async () => {
                        const course = await createEnrolledCourse(chapterSetup);
                        const [chapter] = course.chapters;
                        const [quizId = ""] = chapter.exercises.map(
                            ({ id }) => id,
                        );
                        await doChapterWork(chapter, {
                            read: true,
                            quiz: "right",
                        });
                        await studentApi.homework.submitHomework(
                            course.courseId,
                            chapter.chapterId,
                            answerBeforeRevoke,
                        );
                        await adminApi.enrolments.removeStudent(
                            course.courseId,
                            registeredStudent.email,
                        );
                        return {
                            courseId: course.courseId,
                            chapterId: chapter.chapterId,
                            quizId,
                        };
                    });

                const readChapter = () =>
                    studentApi.chapters.getChapterRequest(courseId, chapterId);

                await test.step("Read the chapter as the student", async () => {
                    await expectEnrolFirst(await readChapter());
                });

                await test.step("Send the request from the table", async () => {
                    await expectOk(
                        await row.comeBack({
                            adminApi,
                            studentApi,
                            email: registeredStudent.email,
                            courseId,
                        }),
                    );
                });

                await test.step("Read the chapter as the student", async () => {
                    const response = await readChapter();
                    expect(response.status()).toBe(200);
                    expect(await response.json()).toMatchObject({
                        read: true,
                        exercises: [
                            { id: quizId, passed: 1, saved_answer: "0" },
                        ],
                        submission: {
                            content: answerBeforeRevoke,
                            status: "PENDING",
                        },
                    });
                });
            },
        );
    }

    test(
        "[API-1404] Homework of a removed student can be reviewed, and the student sees the result after enrolling again",
        { tag: ["@api", "@participants"] },
        async ({ createRevokedSubmittedLesson, adminApi, studentApi }) => {
            const feedback = "Чудова робота";

            const { courseId, chapterId, submissionId } =
                await test.step("Send homework as the student and revoke the access", () =>
                    createRevokedSubmittedLesson(answerBeforeRevoke));

            const readChapter = () =>
                studentApi.chapters.getChapterRequest(courseId, chapterId);

            await test.step("Review the submission as the admin", async () => {
                await expectOk(
                    await adminApi.homework.reviewHomeworkRequest(
                        courseId,
                        submissionId,
                        { status: "ACCEPTED", feedback },
                    ),
                );
            });

            await test.step("As the student, read the chapter and send homework", async () => {
                await expectEnrolFirst(await readChapter());
                await expectEnrolFirst(
                    await studentApi.homework.submitHomeworkRequest(
                        courseId,
                        chapterId,
                        { content: "Друга відповідь" },
                    ),
                );
            });

            await test.step("Enrol again as the student", async () => {
                const response =
                    await studentApi.enrolments.enrolRequest(courseId);
                expect(response.status()).toBe(200);
            });

            await test.step("Read the chapter as the student", async () => {
                const { submission } = await studentApi.chapters.getChapter(
                    courseId,
                    chapterId,
                );
                expect(submission).toMatchObject({
                    content: answerBeforeRevoke,
                    status: "ACCEPTED",
                    feedback,
                });
            });
        },
    );
});
