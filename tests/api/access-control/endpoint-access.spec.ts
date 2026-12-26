// plan: specs/access-control.plan.md
import type { APIResponse } from "@playwright/test";
import type { RequestOptions } from "@api";
import { demoCourse, messages } from "@data";
import { expect, test, type Api, type Cleanup } from "@fixtures";
import {
    fileContent,
    homeworkTask,
    secondAnswer,
    textFile,
} from "./access-control.data";
import {
    createTargetCourse,
    readCourseState,
    type TargetCourse,
} from "./target-course";

type EndpointRequest = {
    /** Who may send it. */
    sender: "admin" | "outsider" | "learner";
    /** The status that the allowed sender gets. */
    success: number;
    send: (
        api: Api,
        target: TargetCourse,
        options: RequestOptions,
        cleanup: Cleanup,
    ) => Promise<APIResponse>;
};

/** The requests table of the plan. */
const requests = {
    R01: {
        sender: "admin",
        success: 200,
        send: (api, _, options) => api.courses.getAdminCoursesRequest(options),
    },
    R02: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.courses.getAdminCourseRequest(target.courseId, options),
    },
    R03: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.chapters.getAdminChapterRequest(
                target.courseId,
                target.chapterId,
                options,
            ),
    },
    R04: {
        sender: "admin",
        success: 201,
        send: async (api, target, options, cleanup) => {
            const response = await api.courses.createCourseRequest(
                { title: target.newTitle },
                options,
            );
            // Also a rejected request that creates a course by mistake
            await cleanup.addCourseFrom(response);
            return response;
        },
    },
    R05: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.courses.updateCourseRequest(
                target.courseId,
                {
                    title: target.newTitle,
                    description: "x",
                    category: "",
                    published: false,
                },
                options,
            ),
    },
    R06: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.courses.deleteCourseRequest(target.courseId, options),
    },
    R07: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.enrolments.addStudentRequest(
                target.courseId,
                { email: target.outsiderEmail },
                options,
            ),
    },
    R08: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.enrolments.removeStudentRequest(
                target.courseId,
                { email: target.learnerEmail },
                options,
            ),
    },
    R09: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.homework.reviewHomeworkRequest(
                target.courseId,
                target.submissionId,
                { status: "ACCEPTED", feedback: "" },
                options,
            ),
    },
    R10: {
        sender: "admin",
        success: 201,
        send: (api, target, options) =>
            api.attachments.uploadAttachmentRequest(
                target.courseId,
                { file: textFile(target.newFileName, "rejected") },
                options,
            ),
    },
    R11: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.attachments.deleteAttachmentRequest(
                target.courseId,
                target.fileId,
                options,
            ),
    },
    R12: {
        sender: "admin",
        success: 201,
        send: (api, target, options) =>
            api.chapters.createChapterRequest(
                target.courseId,
                { title: "Новий розділ" },
                options,
            ),
    },
    R13: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.chapters.updateChapterRequest(
                target.courseId,
                target.chapterId,
                {
                    title: "Змінений розділ",
                    notes: "Changed",
                    video_url: "",
                    homework: homeworkTask,
                    published: true,
                },
                options,
            ),
    },
    R14: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.chapters.deleteChapterRequest(
                target.courseId,
                target.chapterId,
                options,
            ),
    },
    R15: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.chapters.reorderChaptersRequest(
                target.courseId,
                { ids: [target.secondChapterId, target.chapterId] },
                options,
            ),
    },
    R16: {
        sender: "admin",
        success: 201,
        send: (api, target, options) =>
            api.exercises.createExerciseRequest(
                target.courseId,
                target.chapterId,
                {
                    title: "Нова вправа",
                    kind: "QUIZ",
                    prompt: "?",
                    options: ["1", "2"],
                    answer: 0,
                },
                options,
            ),
    },
    R17: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.exercises.updateExerciseRequest(
                target.courseId,
                target.chapterId,
                target.quizId,
                {
                    title: "Змінений квіз",
                    kind: "QUIZ",
                    prompt: "?",
                    options: ["1", "2"],
                    answer: 1,
                },
                options,
            ),
    },
    R18: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.exercises.deleteExerciseRequest(
                target.courseId,
                target.chapterId,
                target.quizId,
                options,
            ),
    },
    R19: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.exercises.reorderExercisesRequest(
                target.courseId,
                target.chapterId,
                { ids: [target.codeId, target.quizId] },
                options,
            ),
    },
    R20: {
        sender: "admin",
        success: 200,
        send: (api, target, options) =>
            api.users.deleteUserRequest(target.learnerId, options),
    },
    R21: {
        sender: "outsider",
        success: 200,
        send: (api, target, options) =>
            api.enrolments.enrolRequest(target.courseId, options),
    },
    R22: {
        sender: "learner",
        success: 200,
        send: (api, target, options) =>
            api.chapters.getChapterRequest(
                target.courseId,
                target.chapterId,
                options,
            ),
    },
    R23: {
        sender: "learner",
        success: 200,
        send: (api, target, options) =>
            api.attachments.downloadAttachmentRequest(
                target.courseId,
                target.fileId,
                options,
            ),
    },
    R24: {
        sender: "learner",
        success: 200,
        send: (api, target, options) =>
            api.chapters.setProgressRequest(
                target.courseId,
                target.chapterId,
                { done: true },
                options,
            ),
    },
    R25: {
        sender: "learner",
        success: 200,
        send: (api, target, options) =>
            api.exercises.attemptExerciseRequest(
                target.courseId,
                target.chapterId,
                target.quizId,
                { answer: 0 },
                options,
            ),
    },
    R26: {
        sender: "learner",
        success: 200,
        send: (api, target, options) =>
            api.homework.submitHomeworkRequest(
                target.courseId,
                target.chapterId,
                { content: secondAnswer },
                options,
            ),
    },
} satisfies Record<string, EndpointRequest>;

/** The session of the request's allowed sender. */
function senderOf(
    { sender }: EndpointRequest,
    {
        adminApi,
        studentApi,
        target,
    }: { adminApi: Api; studentApi: Api; target: TargetCourse },
): Api {
    const senders = {
        admin: adminApi,
        outsider: studentApi,
        learner: target.learnerApi,
    };
    return senders[sender];
}

/** The course state before any request from the table has succeeded. */
const untouchedState = {
    adminCourse: { status: 200 },
    adminChapter: { status: 200 },
    learnerLesson: {
        status: 200,
        body: {
            read: false,
            submission: { status: "REVISION" },
            exercises: [{ passed: 0 }, { passed: 0 }],
        },
    },
    outsiderCourse: { status: 200, enrolled: false },
    file: { status: 200, content: fileContent },
    adminPage: { status: 200, listsFile: true, listsNewFile: false },
    adminCourses: { status: 200, withNewTitle: 0 },
};

const foreignOrigin = "https://evil.example";

const guestCases = [
    {
        testId: "API-0701",
        title: "Guest can't list all courses",
        request: "R01",
    },
    {
        testId: "API-0702",
        title: "Guest can't read a course as admin",
        request: "R02",
    },
    {
        testId: "API-0703",
        title: "Guest can't read quiz answers",
        request: "R03",
    },
    {
        testId: "API-0704",
        title: "Guest can't create a course",
        request: "R04",
    },
    {
        testId: "API-0705",
        title: "Guest can't update a course",
        request: "R05",
    },
    {
        testId: "API-0706",
        title: "Guest can't delete a course",
        request: "R06",
    },
    {
        testId: "API-0707",
        title: "Guest can't add a participant",
        request: "R07",
    },
    { testId: "API-0708", title: "Guest can't revoke access", request: "R08" },
    {
        testId: "API-0709",
        title: "Guest can't review homework",
        request: "R09",
    },
    { testId: "API-0710", title: "Guest can't upload a file", request: "R10" },
    { testId: "API-0711", title: "Guest can't delete a file", request: "R11" },
    {
        testId: "API-0712",
        title: "Guest can't create a chapter",
        request: "R12",
    },
    {
        testId: "API-0713",
        title: "Guest can't update a chapter",
        request: "R13",
    },
    {
        testId: "API-0714",
        title: "Guest can't delete a chapter",
        request: "R14",
    },
    {
        testId: "API-0715",
        title: "Guest can't reorder chapters",
        request: "R15",
    },
    {
        testId: "API-0716",
        title: "Guest can't create an exercise",
        request: "R16",
    },
    {
        testId: "API-0717",
        title: "Guest can't update an exercise",
        request: "R17",
    },
    {
        testId: "API-0718",
        title: "Guest can't delete an exercise",
        request: "R18",
    },
    {
        testId: "API-0719",
        title: "Guest can't reorder exercises",
        request: "R19",
    },
    { testId: "API-0720", title: "Guest can't delete a user", request: "R20" },
    { testId: "API-0721", title: "Guest can't enrol", request: "R21" },
    { testId: "API-0722", title: "Guest can't read a lesson", request: "R22" },
    {
        testId: "API-0723",
        title: "Guest can't download a file",
        request: "R23",
    },
    {
        testId: "API-0724",
        title: "Guest can't mark a chapter as read",
        request: "R24",
    },
    { testId: "API-0725", title: "Guest can't answer a quiz", request: "R25" },
    { testId: "API-0726", title: "Guest can't send homework", request: "R26" },
] as const;

const studentCases = [
    {
        testId: "API-0727",
        title: "Student can't list all courses",
        request: "R01",
    },
    {
        testId: "API-0728",
        title: "Student can't read a course as admin",
        request: "R02",
    },
    {
        testId: "API-0729",
        title: "Student can't read quiz answers",
        request: "R03",
    },
    {
        testId: "API-0730",
        title: "Student can't create a course",
        request: "R04",
    },
    {
        testId: "API-0731",
        title: "Student can't update a course",
        request: "R05",
    },
    {
        testId: "API-0732",
        title: "Student can't delete a course",
        request: "R06",
    },
    {
        testId: "API-0733",
        title: "Student can't add a participant",
        request: "R07",
    },
    {
        testId: "API-0734",
        title: "Student can't revoke access",
        request: "R08",
    },
    {
        testId: "API-0735",
        title: "Student can't review homework",
        request: "R09",
    },
    {
        testId: "API-0736",
        title: "Student can't upload a file",
        request: "R10",
    },
    {
        testId: "API-0737",
        title: "Student can't delete a file",
        request: "R11",
    },
    {
        testId: "API-0738",
        title: "Student can't create a chapter",
        request: "R12",
    },
    {
        testId: "API-0739",
        title: "Student can't update a chapter",
        request: "R13",
    },
    {
        testId: "API-0740",
        title: "Student can't delete a chapter",
        request: "R14",
    },
    {
        testId: "API-0741",
        title: "Student can't reorder chapters",
        request: "R15",
    },
    {
        testId: "API-0742",
        title: "Student can't create an exercise",
        request: "R16",
    },
    {
        testId: "API-0743",
        title: "Student can't update an exercise",
        request: "R17",
    },
    {
        testId: "API-0744",
        title: "Student can't delete an exercise",
        request: "R18",
    },
    {
        testId: "API-0745",
        title: "Student can't reorder exercises",
        request: "R19",
    },
    {
        testId: "API-0746",
        title: "Student can't delete a user",
        request: "R20",
    },
] as const;

const foreignOriginCases = [
    {
        testId: "API-0747",
        title: "Foreign origin can't create a course",
        request: "R04",
    },
    {
        testId: "API-0748",
        title: "Foreign origin can't update a course",
        request: "R05",
    },
    {
        testId: "API-0749",
        title: "Foreign origin can't delete a course",
        request: "R06",
    },
    {
        testId: "API-0750",
        title: "Foreign origin can't add a participant",
        request: "R07",
    },
    {
        testId: "API-0751",
        title: "Foreign origin can't revoke access",
        request: "R08",
    },
    {
        testId: "API-0752",
        title: "Foreign origin can't review homework",
        request: "R09",
    },
    {
        testId: "API-0753",
        title: "Foreign origin can't upload a file",
        request: "R10",
    },
    {
        testId: "API-0754",
        title: "Foreign origin can't delete a file",
        request: "R11",
    },
    {
        testId: "API-0755",
        title: "Foreign origin can't create a chapter",
        request: "R12",
    },
    {
        testId: "API-0756",
        title: "Foreign origin can't update a chapter",
        request: "R13",
    },
    {
        testId: "API-0757",
        title: "Foreign origin can't delete a chapter",
        request: "R14",
    },
    {
        testId: "API-0758",
        title: "Foreign origin can't reorder chapters",
        request: "R15",
    },
    {
        testId: "API-0759",
        title: "Foreign origin can't create an exercise",
        request: "R16",
    },
    {
        testId: "API-0760",
        title: "Foreign origin can't update an exercise",
        request: "R17",
    },
    {
        testId: "API-0761",
        title: "Foreign origin can't delete an exercise",
        request: "R18",
    },
    {
        testId: "API-0762",
        title: "Foreign origin can't reorder exercises",
        request: "R19",
    },
    {
        testId: "API-0763",
        title: "Foreign origin can't delete a user",
        request: "R20",
    },
    { testId: "API-0764", title: "Foreign origin can't enrol", request: "R21" },
    {
        testId: "API-0765",
        title: "Foreign origin can't mark a chapter as read",
        request: "R24",
    },
    {
        testId: "API-0766",
        title: "Foreign origin can't answer a quiz",
        request: "R25",
    },
    {
        testId: "API-0767",
        title: "Foreign origin can't send homework",
        request: "R26",
    },
] as const;

const noOriginCases = [
    {
        testId: "API-0768",
        title: "Request without Origin can't create a course",
        request: "R04",
    },
    {
        testId: "API-0769",
        title: "Request without Origin can't delete a course",
        request: "R06",
    },
    {
        testId: "API-0770",
        title: "Request without Origin can't upload a file",
        request: "R10",
    },
    {
        testId: "API-0771",
        title: "Request without Origin can't update a chapter",
        request: "R13",
    },
] as const;

/** Both tables of rejected Origin headers: a foreign one, and none at all. */
const wrongOriginCases = [
    ...foreignOriginCases.map((row) => ({ ...row, origin: foreignOrigin })),
    ...noOriginCases.map((row) => ({ ...row, origin: undefined })),
];

const originCases = [
    {
        testId: "API-0772",
        title: "Foreign origin can't sign up, in or out",
        origin: foreignOrigin,
    },
    {
        testId: "API-0773",
        title: "Missing Origin can't sign up, in or out",
        origin: undefined,
    },
];

test.describe("Every endpoint rejects the wrong sender", () => {
    for (const row of guestCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@access-control"] },
            async ({
                adminApi,
                studentApi,
                guestApi,
                registeredStudent,
                openApiAs,
                cleanup,
            }) => {
                const request = requests[row.request];

                const target =
                    await test.step("Create the target course", async () =>
                        createTargetCourse(
                            {
                                adminApi,
                                learnerApi: await openApiAs(),
                                outsiderEmail: registeredStudent.email,
                            },
                            cleanup,
                        ));

                await test.step("Send the request from the table as a guest", async () => {
                    const response = await request.send(
                        guestApi,
                        target,
                        {},
                        cleanup,
                    );
                    expect(response.status()).toBe(401);
                    expect(await response.json()).toEqual({
                        error: messages.signInRequired,
                    });
                });

                await test.step("Send the same request as its allowed sender", async () => {
                    const sender = senderOf(request, {
                        adminApi,
                        studentApi,
                        target,
                    });
                    const response = await request.send(
                        sender,
                        target,
                        {},
                        cleanup,
                    );
                    expect(response.status()).toBe(request.success);
                });
            },
        );
    }

    for (const row of studentCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@access-control"] },
            async ({
                adminApi,
                studentApi,
                registeredStudent,
                openApiAs,
                cleanup,
            }) => {
                const request = requests[row.request];

                const target =
                    await test.step("Create the target course", async () =>
                        createTargetCourse(
                            {
                                adminApi,
                                learnerApi: await openApiAs(),
                                outsiderEmail: registeredStudent.email,
                            },
                            cleanup,
                        ));

                const apis = { adminApi, outsiderApi: studentApi };

                const before =
                    await test.step("Read the course state", async () => {
                        const state = await readCourseState(apis, target);
                        expect(state).toMatchObject(untouchedState);
                        return state;
                    });

                await test.step("Send the request from the table as the outsider", async () => {
                    const response = await request.send(
                        studentApi,
                        target,
                        {},
                        cleanup,
                    );
                    expect(response.status()).toBe(403);
                    expect(await response.json()).toEqual({
                        error: messages.adminRightsRequired,
                    });
                });

                await test.step("Read the course state again", async () => {
                    expect(await readCourseState(apis, target)).toEqual(before);
                });

                await test.step("Send the same request as the admin", async () => {
                    const response = await request.send(
                        adminApi,
                        target,
                        {},
                        cleanup,
                    );
                    expect(response.status()).toBe(request.success);
                });
            },
        );
    }

    for (const row of wrongOriginCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@access-control"] },
            async ({
                adminApi,
                studentApi,
                registeredStudent,
                openApiAs,
                cleanup,
            }) => {
                const request = requests[row.request];

                const target =
                    await test.step("Create the target course", async () =>
                        createTargetCourse(
                            {
                                adminApi,
                                learnerApi: await openApiAs(),
                                outsiderEmail: registeredStudent.email,
                            },
                            cleanup,
                        ));

                const sender = senderOf(request, {
                    adminApi,
                    studentApi,
                    target,
                });
                const apis = { adminApi, outsiderApi: studentApi };

                const before =
                    await test.step("Read the course state", async () => {
                        const state = await readCourseState(apis, target);
                        expect(state).toMatchObject(untouchedState);
                        return state;
                    });

                await test.step("Send the request from the table as its allowed sender, with the wrong Origin", async () => {
                    const response = await request.send(
                        sender,
                        target,
                        { headers: { Origin: row.origin } },
                        cleanup,
                    );
                    expect(response.status()).toBe(403);
                    expect(await response.json()).toEqual({
                        error: messages.invalidOrigin,
                    });
                });

                await test.step("Read the course state again", async () => {
                    expect(await readCourseState(apis, target)).toEqual(before);
                });

                await test.step("Send the same request with the app's own `Origin`", async () => {
                    const response = await request.send(
                        sender,
                        target,
                        {},
                        cleanup,
                    );
                    expect(response.status()).toBe(request.success);
                });
            },
        );
    }

    for (const row of originCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@access-control"] },
            async ({ guestApi, openApiAs, unregisteredStudent, cleanup }) => {
                const wrongOrigin = { headers: { Origin: row.origin } };
                const { email, password } = unregisteredStudent;
                const expectRejectedOrigin = async (response: APIResponse) => {
                    expect(response.status()).toBe(403);
                    expect(await response.json()).toEqual({
                        error: messages.invalidOrigin,
                    });
                    expect(response.headers()["set-cookie"]).toBeUndefined();
                };

                await test.step("Send the sign-up as a guest, with the Origin from the table", async () => {
                    const response = await guestApi.users.signUpRequest(
                        unregisteredStudent,
                        wrongOrigin,
                    );
                    await cleanup.addUserFrom(response);
                    await expectRejectedOrigin(response);
                });

                await test.step("Sign in as another guest: no account was created", async () => {
                    const anotherGuest = await openApiAs();
                    const response = await anotherGuest.users.signInRequest({
                        email,
                        password,
                    });
                    expect(response.status()).toBe(401);
                });

                await test.step("Send the sign-up again with the app's own `Origin`", async () => {
                    const response =
                        await guestApi.users.signUpRequest(unregisteredStudent);
                    await cleanup.addUserFrom(response);
                    expect(response.status()).toBe(201);
                });

                await test.step("Sign in as another guest, with the Origin from the table", async () => {
                    const anotherGuest = await openApiAs();
                    const response = await anotherGuest.users.signInRequest(
                        { email, password },
                        wrongOrigin,
                    );
                    await expectRejectedOrigin(response);
                });

                await test.step("Sign out in the student's session, with the Origin from the table", async () => {
                    const response =
                        await guestApi.users.signOutRequest(wrongOrigin);
                    await expectRejectedOrigin(response);
                });

                await test.step("Enrol in the demo course in the same session", async () => {
                    const response = await guestApi.enrolments.enrolRequest(
                        demoCourse.id,
                    );
                    expect(response.status()).toBe(200);
                });
            },
        );
    }
});
