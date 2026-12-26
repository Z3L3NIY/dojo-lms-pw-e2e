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
