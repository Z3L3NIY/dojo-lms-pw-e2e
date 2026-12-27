import type { AttachmentData } from "@api";

export const fileContent = "material";

/** A small text file to upload. */
export const textFile = (
    name = "material.txt",
    content = fileContent,
): AttachmentData => ({
    name,
    mimeType: "text/plain",
    buffer: Buffer.from(content),
});

/** The largest file that the app accepts: 5 MiB. */
export const maxFileSize = 5 * 1024 * 1024;

/** A file of exactly this many bytes, made in memory. */
export const fileOfSize = (name: string, size: number): AttachmentData => ({
    name,
    mimeType: "application/octet-stream",
    buffer: Buffer.alloc(size, "a"),
});
