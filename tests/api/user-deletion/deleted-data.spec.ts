// plan: specs/accounts-gaps.plan.md
import type { Lesson, ReviewData, User } from "@api";
import { homeworkTask, messages, quizExercise, sumExercise } from "@data";
import { expect, test, type ChapterWork } from "@fixtures";

const chapterWithExercises = {
    notes: "Конспект розділу",
    homework: homeworkTask,
    exercises: [quizExercise, sumExercise],
};

/** Read, both exercises passed, homework sent. */
const allWork: ChapterWork = {
    read: true,
    quiz: "right",
    code: "passed",
    homework: "pending",
};

const acceptance: ReviewData = { status: "ACCEPTED", feedback: "" };

test.describe("Data of a deleted user", () => {
    test(
        "[API-1703] Deleting a user removes their homework",
        { tag: ["@api", "@user-deletion"] },
        async ({
            adminApi,
            studentApi,
            registeredStudent,
            createEnrolledCourse,
            doChapterWork,
        }) => {
            const { courseId, submissionId } =
                await test.step("Create the course and do the student's work", async () => {
                    const {
                        courseId,
                        chapters: [chapter],
                    } = await createEnrolledCourse(chapterWithExercises);
                    await doChapterWork(chapter, allWork);
                    const submissionId =
                        await studentApi.chapters.getSubmissionId(
                            courseId,
                            chapter.chapterId,
                        );
                    return { courseId, submissionId };
                });

            await test.step("Review the student's submission as the admin", async () => {
                const response = await adminApi.homework.reviewHomeworkRequest(
                    courseId,
                    submissionId,
                    acceptance,
                );

                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Delete the student, who now has an enrolment, a read mark, attempts and homework", async () => {
                const response = await adminApi.users.deleteUserRequest(
                    registeredStudent.id,
                );

                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Send the same review again", async () => {
                const response = await adminApi.homework.reviewHomeworkRequest(
                    courseId,
                    submissionId,
                    acceptance,
                );

                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.submissionNotFound,
                });
            });
        },
    );

    test(
        "[API-1704] Deleting a user keeps another student's account and work",
        { tag: ["@api", "@user-deletion"] },
        async ({
            adminApi,
            guestApi,
            registeredStudent,
            signUpAnotherStudent,
            createEnrolledCourse,
            doChapterWork,
        }) => {
            const { courseId, chapterId, other } =
                await test.step("Create the course and do the work of two students", async () => {
                    const {
                        courseId,
                        chapters: [chapter],
                    } = await createEnrolledCourse(chapterWithExercises);
                    await doChapterWork(chapter, allWork);
                    const other = await signUpAnotherStudent();
                    await other.api.enrolments.enrol(courseId);
                    await doChapterWork(chapter, allWork, other.api);
                    return { courseId, chapterId: chapter.chapterId, other };
                });

            const before =
                await test.step("Read the other student's lesson", async () => {
                    const response = await other.api.chapters.getChapterRequest(
                        courseId,
                        chapterId,
                    );

                    expect(response.status()).toBe(200);
                    const lesson = (await response.json()) as Lesson;
                    expect(lesson).toMatchObject({
                        read: true,
                        exercises: [{ passed: 1 }, { passed: 1 }],
                        submission: { status: "PENDING" },
                    });
                    return lesson;
                });

            await test.step("Delete the first student", async () => {
                const response = await adminApi.users.deleteUserRequest(
                    registeredStudent.id,
                );

                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Read the other student's lesson again with the same session", async () => {
                const response = await other.api.chapters.getChapterRequest(
                    courseId,
                    chapterId,
                );

                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual(before);
            });

            await test.step("Sign in with the other student's e-mail and password as a guest", async () => {
                const response = await guestApi.users.signInRequest({
                    email: other.email,
                    password: other.password,
                });

                expect(response.status()).toBe(200);
            });

            await test.step("Review the other student's submission as the admin", async () => {
                const response = await adminApi.homework.reviewHomeworkRequest(
                    courseId,
                    String(before.submission?.id),
                    acceptance,
                );

                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });
        },
    );

    test(
        "[API-1707] A deleted user's email can be registered again, without the old data",
        { tag: ["@api", "@user-deletion"] },
        async ({
            adminApi,
            guestApi,
            registeredStudent,
            unregisteredStudent,
            cleanup,
            createEnrolledCourse,
            doChapterWork,
        }) => {
            const { courseId, chapterId } =
                await test.step("Create the course and do the student's work", async () => {
                    const {
                        courseId,
                        chapters: [chapter],
                    } = await createEnrolledCourse(chapterWithExercises);
                    await doChapterWork(chapter, allWork);
                    return { courseId, chapterId: chapter.chapterId };
                });

            await test.step("Delete the student as the admin", async () => {
                const response = await adminApi.users.deleteUserRequest(
                    registeredStudent.id,
                );

                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Sign up as a guest with the same name, e-mail and password", async () => {
                // The data that `registeredStudent` was signed up with
                const response =
                    await guestApi.users.signUpRequest(unregisteredStudent);
                await cleanup.addUserFrom(response);

                expect(response.status()).toBe(201);
                const { user } = (await response.json()) as { user: User };
                expect(user.email).toBe(registeredStudent.email);
                expect(user.id).not.toBe(registeredStudent.id);
            });

            await test.step("Read the course's lesson with the new session", async () => {
                const response = await guestApi.chapters.getChapterRequest(
                    courseId,
                    chapterId,
                );

                expect(response.status()).toBe(403);
                expect(await response.json()).toEqual({
                    error: messages.enrolFirst,
                });
            });

            await test.step("Enrol in the course, then read the lesson again", async () => {
                await guestApi.enrolments.enrol(courseId);
                const response = await guestApi.chapters.getChapterRequest(
                    courseId,
                    chapterId,
                );

                expect(response.status()).toBe(200);
                expect(await response.json()).toMatchObject({
                    read: false,
                    exercises: [
                        { passed: 0, saved_answer: "" },
                        { passed: 0, saved_answer: "" },
                    ],
                    submission: null,
                });
            });
        },
    );
});
