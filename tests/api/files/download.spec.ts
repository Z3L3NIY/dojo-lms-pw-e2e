// plan: specs/files.plan.md
import type { APIResponse } from "@playwright/test";
import { textFile } from "@data";
import { expect, test } from "@fixtures";

const dispositionPrefix = "attachment; filename*=UTF-8''";

/** The URL-decoded name in `Content-Disposition`. */
const downloadName = (response: APIResponse): string => {
    const disposition = response.headers()["content-disposition"] ?? "";
    return decodeURIComponent(disposition.replace(dispositionPrefix, ""));
};

const downloadCases = [
    {
        testId: "API-1501",
        title: "HTML in a text file is downloaded, not rendered",
        file: {
            name: "сторінка №1.txt",
            mimeType: "text/html",
            buffer: Buffer.from("<script>alert(1)</script>"),
        },
    },
    {
        testId: "API-1502",
        title: "Binary content comes back byte for byte",
        file: {
            name: "picture.png",
            mimeType: "image/png",
            buffer: Buffer.from(Array.from({ length: 256 }, (_, byte) => byte)),
        },
    },
];

test.describe("Downloading a file through the API", () => {
    for (const row of downloadCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@files"] },
            async ({ createEnrolledFileLesson, studentApi }) => {
                const {
                    courseId,
                    fileIds: [fileId],
                } =
                    await test.step("Create a course with the file and an enrolled student", () =>
                        createEnrolledFileLesson(row.file));

                await test.step("Download the file as the student", async () => {
                    const response =
                        await studentApi.attachments.downloadAttachmentRequest(
                            courseId,
                            fileId,
                        );
                    expect(response.status()).toBe(200);
                    expect(response.headers()).toMatchObject({
                        "content-type": "application/octet-stream",
                        "x-content-type-options": "nosniff",
                        "cache-control": "private, no-store",
                    });
                    expect(response.headers()["content-disposition"]).toMatch(
                        /^attachment; filename\*=UTF-8''/,
                    );
                    expect(downloadName(response)).toBe(row.file.name);
                    expect(await response.body()).toEqual(row.file.buffer);
                });
            },
        );
    }

    // Known bug B10 (known-issues.md): the end of a long name is cut together with its extension
    test.fail(
        "[API-1520] A name over 180 characters is shortened and keeps its extension",
        { tag: ["@api", "@files"] },
        async ({ createEnrolledFileLesson, studentApi }) => {
            const {
                courseId,
                fileIds: [fileId],
            } =
                await test.step("Create a course with the file and an enrolled student", () =>
                    createEnrolledFileLesson(
                        textFile(`${"n".repeat(177)}.txt`),
                    ));

            await test.step("Download the file as the student", async () => {
                const response =
                    await studentApi.attachments.downloadAttachmentRequest(
                        courseId,
                        fileId,
                    );
                expect(response.status()).toBe(200);
                expect(downloadName(response)).toBe(`${"n".repeat(176)}.txt`);
            });
        },
    );

    test(
        "[API-1522] Slashes in a name are replaced with underscores",
        { tag: ["@api", "@files"] },
        async ({ createEnrolledFileLesson, studentApi }) => {
            const {
                courseId,
                fileIds: [fileId],
            } =
                await test.step("Create a course with the file and an enrolled student", () =>
                    createEnrolledFileLesson(textFile("dir/sub\\x.txt")));

            await test.step("Download the file as the student", async () => {
                const response =
                    await studentApi.attachments.downloadAttachmentRequest(
                        courseId,
                        fileId,
                    );
                expect(response.status()).toBe(200);
                expect(downloadName(response)).toBe("dir_sub_x.txt");
            });
        },
    );
});
