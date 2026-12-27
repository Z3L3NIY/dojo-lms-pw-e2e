// plan: specs/files.plan.md
import { fileContent, messages, textFile } from "@data";
import { expect, test, type Api } from "@fixtures";

/** The status of a download, and the text of the file or the error. */
const download = async (api: Api, courseId: string, fileId: string) => {
    const response = await api.attachments.downloadAttachmentRequest(
        courseId,
        fileId,
    );
    return { status: response.status(), body: await response.text() };
};

const fileNotFound = {
    status: 404,
    body: JSON.stringify({ error: messages.fileNotFound }),
};

test.describe("Deleting a file through the API", () => {
    test(
        "[API-1519] A deleted file can't be downloaded or deleted again",
        { tag: ["@api", "@files"] },
        async ({ createEnrolledFileLesson, adminApi, studentApi }) => {
            const {
                courseId,
                fileIds: [oldId, keptId],
            } =
                await test.step("Create a course with two files and an enrolled student", () =>
                    createEnrolledFileLesson(
                        textFile("old.txt"),
                        textFile("kept.txt"),
                    ));

            await test.step("Download both files as the student", async () => {
                const oldFile = await download(studentApi, courseId, oldId);
                expect(oldFile.status).toBe(200);
                const keptFile = await download(studentApi, courseId, keptId);
                expect(keptFile.status).toBe(200);
            });

            await test.step("Delete `old.txt` as the admin", async () => {
                const response =
                    await adminApi.attachments.deleteAttachmentRequest(
                        courseId,
                        oldId,
                    );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ ok: true });
            });

            await test.step("Download `old.txt` as the student, and as the admin", async () => {
                expect(await download(studentApi, courseId, oldId)).toEqual(
                    fileNotFound,
                );
                expect(await download(adminApi, courseId, oldId)).toEqual(
                    fileNotFound,
                );
            });

            await test.step("Delete `old.txt` again as the admin", async () => {
                const response =
                    await adminApi.attachments.deleteAttachmentRequest(
                        courseId,
                        oldId,
                    );
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.fileNotFound,
                });
            });

            await test.step("Download `kept.txt` as the student", async () => {
                expect(await download(studentApi, courseId, keptId)).toEqual({
                    status: 200,
                    body: fileContent,
                });
            });
        },
    );

    test(
        "[API-1521] Deleting one of two files with the same name keeps the other",
        { tag: ["@api", "@files"] },
        async ({ createEnrolledFileLesson, adminApi, studentApi }) => {
            const { courseId } =
                await test.step("Create a course and an enrolled student", () =>
                    createEnrolledFileLesson());

            const { firstId, secondId } =
                await test.step("As the admin, upload `material.txt` with the content `first`, then `material.txt` with the content `second`", async () => {
                    const upload = async (content: string) => {
                        const response =
                            await adminApi.attachments.uploadAttachmentRequest(
                                courseId,
                                { file: textFile("material.txt", content) },
                            );
                        expect(response.status()).toBe(201);
                        const { id } = (await response.json()) as {
                            id: string;
                        };
                        return id;
                    };
                    const ids = {
                        firstId: await upload("first"),
                        secondId: await upload("second"),
                    };
                    expect(ids.secondId).not.toBe(ids.firstId);
                    return ids;
                });

            await test.step("Download both files as the student", async () => {
                expect(await download(studentApi, courseId, firstId)).toEqual({
                    status: 200,
                    body: "first",
                });
                expect(await download(studentApi, courseId, secondId)).toEqual({
                    status: 200,
                    body: "second",
                });
            });

            await test.step("Delete the first file as the admin", async () => {
                const response =
                    await adminApi.attachments.deleteAttachmentRequest(
                        courseId,
                        firstId,
                    );
                expect(response.status()).toBe(200);
            });

            await test.step("Download both files as the student", async () => {
                expect(await download(studentApi, courseId, firstId)).toEqual(
                    fileNotFound,
                );
                expect(await download(studentApi, courseId, secondId)).toEqual({
                    status: 200,
                    body: "second",
                });
            });
        },
    );
});
