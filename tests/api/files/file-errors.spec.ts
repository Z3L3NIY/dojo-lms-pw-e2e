// plan: specs/files.plan.md
import { fileContent, messages, textFile } from "@data";
import { expect, test, type Api } from "@fixtures";

const brokenForm = {
    headers: { "Content-Type": "multipart/form-data; boundary=x" },
};

const noFileCases = [
    {
        testId: "API-1512",
        title: "File under another field name",
        send: (api: Api, courseId: string) =>
            api.attachments.uploadAttachmentRequest(courseId, {
                upload: textFile(),
            }),
    },
    {
        testId: "API-1513",
        title: "Text instead of a file",
        send: (api: Api, courseId: string) =>
            api.attachments.uploadAttachmentRequest(courseId, {
                file: fileContent,
            }),
    },
    {
        testId: "API-1514",
        title: "JSON instead of a form",
        send: (api: Api, courseId: string) =>
            api.attachments.uploadAttachmentBodyRequest(courseId, {
                file: fileContent,
            }),
    },
    {
        testId: "API-1515",
        title: "Broken multipart body",
        send: (api: Api, courseId: string) =>
            api.attachments.uploadAttachmentBodyRequest(
                courseId,
                "aaaaaaaaaa",
                brokenForm,
            ),
    },
    {
        testId: "API-1516",
        title: "Empty body",
        send: (api: Api, courseId: string) =>
            api.attachments.uploadAttachmentBodyRequest(courseId),
    },
];

const unknownCourseCases = [
    {
        testId: "API-1517",
        title: "Upload to an unknown course",
        send: (api: Api, courseId: string) =>
            api.attachments.uploadAttachmentRequest(courseId, {
                file: textFile(),
            }),
    },
    {
        testId: "API-1518",
        title: "Delete in an unknown course",
        send: (api: Api, courseId: string) =>
            api.attachments.deleteAttachmentRequest(
                courseId,
                `unknown-${crypto.randomUUID()}`,
            ),
    },
];

test.describe("Rejected upload and delete requests", () => {
    for (const row of noFileCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@files"] },
            async ({ createCourse, adminApi }) => {
                const { courseId } = await test.step("Create a course", () =>
                    createCourse());

                await test.step("Send the body from the table to the course's `attachments`", async () => {
                    const response = await row.send(adminApi, courseId);
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({
                        error: messages.chooseFile,
                    });
                });
            },
        );
    }

    for (const row of unknownCourseCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@files"] },
            async ({ adminApi }) => {
                await test.step("Send the request from the table with an unknown course ID", async () => {
                    const response = await row.send(
                        adminApi,
                        `unknown-${crypto.randomUUID()}`,
                    );
                    expect(response.status()).toBe(404);
                    expect(await response.json()).toEqual({
                        error: messages.courseNotFound,
                    });
                });
            },
        );
    }
});
