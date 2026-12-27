// plan: specs/files.plan.md
import {
    fileContent,
    fileOfSize,
    maxFileSize,
    messages,
    textFile,
} from "@data";
import { expect, test } from "@fixtures";

/** The largest upload body that the server reads: 5 MiB + 8 KiB. */
const maxBodySize = maxFileSize + 8 * 1024;

/** A valid multipart form with one field `file`, with as much content as makes the body exactly `size` bytes. */
const multipartBodyOfSize = (size: number, fileName: string): Buffer => {
    const head = Buffer.from(
        `--x\r\nContent-Disposition: form-data; name="file"; filename="${fileName}"\r\nContent-Type: text/plain\r\n\r\n`,
    );
    const tail = Buffer.from("\r\n--x--\r\n");
    const content = Buffer.alloc(size - head.length - tail.length, "a");
    return Buffer.concat([head, content, tail]);
};

const sizeCases = [
    { testId: "API-1503", title: "1 byte is enough", size: 1 },
    { testId: "API-1504", title: "5 MiB are allowed", size: maxFileSize },
];

const acceptedNames = [
    "file.pdf",
    "file.txt",
    "file.md",
    "file.csv",
    "file.json",
    "file.png",
    "file.jpg",
    "file.jpeg",
    "file.zip",
    "FILE.PDF",
];

// The extension is added to a unique name
const rejectedCases = [
    {
        testId: "API-1506",
        title: "Empty file is rejected",
        extension: ".txt",
        content: Buffer.alloc(0),
        error: messages.fileSizeLimit,
    },
    {
        testId: "API-1507",
        title: "File of 5 MiB and 1 byte is rejected",
        extension: ".txt",
        content: Buffer.alloc(maxFileSize + 1, "a"),
        error: messages.fileSizeLimit,
    },
    {
        testId: "API-1508",
        title: "HTML file is rejected",
        extension: ".html",
        content: Buffer.from(fileContent),
        error: messages.fileTypeNotAllowed,
    },
    {
        testId: "API-1509",
        title: "Only the last extension counts",
        extension: ".txt.exe",
        content: Buffer.from(fileContent),
        error: messages.fileTypeNotAllowed,
    },
    {
        testId: "API-1510",
        title: "File without an extension is rejected",
        extension: "",
        content: Buffer.from(fileContent),
        error: messages.fileTypeNotAllowed,
    },
];

test.describe("Size and type limits of an upload", () => {
    for (const row of sizeCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@files"] },
            async ({ createCourse, adminApi }) => {
                const { courseId } = await test.step("Create a course", () =>
                    createCourse());

                const file = fileOfSize("limit.txt", row.size);

                const fileId =
                    await test.step("Upload a `.txt` file of the size from the table", async () => {
                        const response =
                            await adminApi.attachments.uploadAttachmentRequest(
                                courseId,
                                { file },
                            );
                        expect(response.status()).toBe(201);
                        const body = (await response.json()) as { id: string };
                        expect(body).toEqual({ id: expect.any(String) });
                        return body.id;
                    });

                await test.step("Download the file as the admin", async () => {
                    const response =
                        await adminApi.attachments.downloadAttachmentRequest(
                            courseId,
                            fileId,
                        );
                    expect(response.status()).toBe(200);
                    const bytes = await response.body();
                    expect(bytes.byteLength).toBe(row.size);
                    // Not toEqual: a failure would print megabytes
                    expect(bytes.equals(file.buffer)).toBe(true);
                });
            },
        );
    }

    test(
        "[API-1505] Every listed file type is accepted, in any letter case",
        { tag: ["@api", "@files"] },
        async ({ createCourse, adminApi }) => {
            const { courseId } = await test.step("Create a course", () =>
                createCourse());

            for (const name of acceptedNames) {
                await test.step(`Upload \`${name}\``, async () => {
                    const response =
                        await adminApi.attachments.uploadAttachmentRequest(
                            courseId,
                            { file: textFile(name) },
                        );
                    expect(response.status()).toBe(201);
                    expect(await response.json()).toEqual({
                        id: expect.any(String),
                    });
                });
            }
        },
    );

    for (const row of rejectedCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@files"] },
            async ({ createCourse, adminApi }) => {
                const { courseId } = await test.step("Create a course", () =>
                    createCourse());

                const name = `${crypto.randomUUID()}${row.extension}`;

                await test.step("Upload the file from the table", async () => {
                    const response =
                        await adminApi.attachments.uploadAttachmentRequest(
                            courseId,
                            {
                                file: {
                                    name,
                                    mimeType: "application/octet-stream",
                                    buffer: row.content,
                                },
                            },
                        );
                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error: row.error });
                });

                await test.step("Read the admin course page", async () => {
                    const response =
                        await adminApi.courses.getAdminCoursePageHtmlRequest(
                            courseId,
                        );
                    expect(response.status()).toBe(200);
                    expect(await response.text()).not.toContain(name);
                });
            },
        );
    }

    test(
        "[API-1511] A request body over 5 MiB + 8 KiB is rejected with 413",
        { tag: ["@api", "@files"] },
        async ({ createCourse, adminApi }) => {
            const { courseId } = await test.step("Create a course", () =>
                createCourse());

            const readName = `${crypto.randomUUID()}.txt`;
            const unreadName = `${crypto.randomUUID()}.txt`;
            const options = {
                headers: {
                    "Content-Type": "multipart/form-data; boundary=x",
                },
            };

            await test.step("Send a body of exactly 5 251 072 bytes", async () => {
                const response =
                    await adminApi.attachments.uploadAttachmentBodyRequest(
                        courseId,
                        multipartBodyOfSize(maxBodySize, readName),
                        options,
                    );
                expect(response.status()).toBe(400);
                expect(await response.json()).toEqual({
                    error: messages.fileSizeLimit,
                });
            });

            await test.step("Send a body of exactly 5 251 073 bytes", async () => {
                const response =
                    await adminApi.attachments.uploadAttachmentBodyRequest(
                        courseId,
                        multipartBodyOfSize(maxBodySize + 1, unreadName),
                        options,
                    );
                expect(response.status()).toBe(413);
                expect(await response.json()).toEqual({
                    error: messages.requestTooLarge,
                });
            });

            await test.step("Read the admin course page", async () => {
                const response =
                    await adminApi.courses.getAdminCoursePageHtmlRequest(
                        courseId,
                    );
                expect(response.status()).toBe(200);
                const html = await response.text();
                expect(html).not.toContain(readName);
                expect(html).not.toContain(unreadName);
            });
        },
    );
});
