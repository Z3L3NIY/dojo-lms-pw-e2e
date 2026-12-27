// plan: specs/participants.plan.md
import { createStudentCredentials, messages } from "@data";
import { expect, test, type Api } from "@fixtures";
import { expectError, expectOk } from "./responses";

/** What a row of rejected requests sends. */
type RosterRequest = {
    adminApi: Api;
    courseId: string;
    /** The new student's e-mail. */
    email: string;
};

const unknownCourseId = "unknown-course";

test.describe("Participant requests through the API", () => {
    test(
        "[API-1405] Admin adds a student to a draft course, and the student gets it once it's published",
        { tag: ["@api", "@participants"] },
        async ({
            createCustomCourse,
            setCoursePublished,
            adminApi,
            studentApi,
            registeredStudent,
        }) => {
            const course =
                await test.step("Create a draft course with a published chapter", () =>
                    createCustomCourse({ published: false }, {}));

            const { courseId } = course;
            const [{ chapterId }] = course.chapters;
            const readChapter = () =>
                studentApi.chapters.getChapterRequest(courseId, chapterId);

            await test.step("Add the student by e-mail as the admin", async () => {
                await expectOk(
                    await adminApi.enrolments.addStudentRequest(courseId, {
                        email: registeredStudent.email,
                    }),
                );
            });

            await test.step("Read the chapter as the student", async () => {
                await expectError(
                    await readChapter(),
                    404,
                    messages.courseNotFound,
                );
            });

            await test.step("Publish the course as the admin", async () => {
                await setCoursePublished(course, true);
            });

            await test.step("Read the chapter as the student, without enrolling", async () => {
                expect((await readChapter()).status()).toBe(200);
            });
        },
    );

    const rejectedCases = [
        {
            testId: "API-1406",
            title: "Request without an e-mail is rejected",
            send: ({ adminApi, courseId }: RosterRequest) =>
                adminApi.enrolments.addStudentRequest(courseId, {}),
            status: 400,
            error: messages.invalidEmail,
        },
        {
            testId: "API-1407",
            title: "Unknown e-mail can't be revoked",
            send: ({ adminApi, courseId }: RosterRequest) =>
                adminApi.enrolments.removeStudentRequest(courseId, {
                    email: createStudentCredentials().email,
                }),
            status: 404,
            error: messages.userNotFound,
        },
        {
            testId: "API-1408",
            title: "Nobody can be added to an unknown course",
            send: ({ adminApi, email }: RosterRequest) =>
                adminApi.enrolments.addStudentRequest(unknownCourseId, {
                    email,
                }),
            status: 404,
            error: messages.courseNotFound,
        },
        {
            testId: "API-1409",
            title: "Nobody can be revoked in an unknown course",
            send: ({ adminApi, email }: RosterRequest) =>
                adminApi.enrolments.removeStudentRequest(unknownCourseId, {
                    email,
                }),
            status: 404,
            error: messages.courseNotFound,
        },
        {
            testId: "API-1410",
            title: "E-mail over 254 characters is an unknown one",
            send: ({ adminApi, courseId }: RosterRequest) =>
                adminApi.enrolments.addStudentRequest(courseId, {
                    email: `${"a".repeat(300)}@example.test`,
                }),
            status: 404,
            error: messages.userNotFound,
        },
        {
            testId: "API-1412",
            title: "Spaces around the e-mail are rejected",
            send: ({ adminApi, courseId, email }: RosterRequest) =>
                adminApi.enrolments.addStudentRequest(courseId, {
                    email: `  ${email}  `,
                }),
            status: 400,
            error: messages.invalidEmail,
        },
    ];

    for (const row of rejectedCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@participants"] },
            async ({ createCourse, adminApi, registeredStudent }) => {
                const { courseId } =
                    await test.step("Create a published course", () =>
                        createCourse());

                await test.step("Send the request from the table as the admin", async () => {
                    const response = await row.send({
                        adminApi,
                        courseId,
                        email: registeredStudent.email,
                    });
                    expect(response.status()).toBe(row.status);
                    expect(await response.json()).toEqual({ error: row.error });
                });
            },
        );
    }

    test(
        "[API-1411] E-mail in another letter case works for adding and revoking",
        { tag: ["@api", "@participants"] },
        async ({ createCourse, adminApi, studentApi, registeredStudent }) => {
            const email = registeredStudent.email.toUpperCase();

            const course = await test.step("Create a published course", () =>
                createCourse({}));

            const { courseId } = course;
            const [{ chapterId }] = course.chapters;
            const readChapter = () =>
                studentApi.chapters.getChapterRequest(courseId, chapterId);

            await test.step("Add the student as the admin, with the e-mail in upper case", async () => {
                await expectOk(
                    await adminApi.enrolments.addStudentRequest(courseId, {
                        email,
                    }),
                );
            });

            await test.step("Read the chapter as the student", async () => {
                expect((await readChapter()).status()).toBe(200);
            });

            await test.step("Revoke the access as the admin, with the e-mail in upper case", async () => {
                await expectOk(
                    await adminApi.enrolments.removeStudentRequest(courseId, {
                        email,
                    }),
                );
            });

            await test.step("Read the chapter as the student", async () => {
                await expectError(
                    await readChapter(),
                    403,
                    messages.enrolFirst,
                );
            });
        },
    );

    test(
        "[API-1413] Revoking access twice is not an error",
        { tag: ["@api", "@participants"] },
        async ({
            createEnrolledCourse,
            adminApi,
            studentApi,
            registeredStudent,
        }) => {
            const course =
                await test.step("Create a published course and enrol the student", () =>
                    createEnrolledCourse({}));

            const { courseId } = course;
            const [{ chapterId }] = course.chapters;
            const readChapter = () =>
                studentApi.chapters.getChapterRequest(courseId, chapterId);
            const revoke = () =>
                adminApi.enrolments.removeStudentRequest(courseId, {
                    email: registeredStudent.email,
                });

            await test.step("Read the chapter as the student", async () => {
                expect((await readChapter()).status()).toBe(200);
            });

            await test.step("Revoke the access as the admin", async () => {
                await expectOk(await revoke());
            });

            await test.step("Read the chapter as the student", async () => {
                await expectError(
                    await readChapter(),
                    403,
                    messages.enrolFirst,
                );
            });

            await test.step("Send the same revoke again as the admin", async () => {
                await expectOk(await revoke());
            });

            await test.step("Read the chapter as the student", async () => {
                await expectError(
                    await readChapter(),
                    403,
                    messages.enrolFirst,
                );
            });
        },
    );
});
