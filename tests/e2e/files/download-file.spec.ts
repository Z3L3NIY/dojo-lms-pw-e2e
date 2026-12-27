// plan: specs/files.plan.md
import { fileContent, textFile } from "@data";
import { expect, test } from "@fixtures";

test.describe("Downloading a file from a lesson", () => {
    test(
        "[E2E-1506] Student downloads a file with its Ukrainian name and unchanged content",
        { tag: ["@e2e", "@files"] },
        async ({
            page,
            createEnrolledFileLesson,
            lessonPage,
            signedInStudent: _,
        }) => {
            const fileName = "Конспект №1.txt";
            const content = "Зміст конспекту";

            const { courseId, chapterId } =
                await test.step("Create a course with the file and an enrolled student", () =>
                    createEnrolledFileLesson(textFile(fileName, content)));

            await test.step("Open the lesson", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(lessonPage.courseFileLink(fileName)).toBeVisible();
            });

            await test.step("Click the link", async () => {
                const download = await lessonPage.downloadFile(fileName);
                expect(download.fileName).toBe(fileName);
                expect(download.content).toBe(content);
                await expect(page).toHaveURL(`/learn/${courseId}/${chapterId}`);
            });
        },
    );

    // Known bug B9 (known-issues.md): a name with an ASCII apostrophe is downloaded under the file's ID
    test.fail(
        "[E2E-1507] A file name with an apostrophe is kept at download",
        { tag: ["@e2e", "@files"] },
        async ({
            createEnrolledFileLesson,
            lessonPage,
            signedInStudent: _,
        }) => {
            const fileName = "Пам'ятка.txt";

            const { courseId, chapterId } =
                await test.step("Create a course with the file and an enrolled student", () =>
                    createEnrolledFileLesson(textFile(fileName)));

            await test.step("Open the lesson", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(lessonPage.courseFileLink(fileName)).toBeVisible();
            });

            await test.step("Click the link", async () => {
                const download = await lessonPage.downloadFile(fileName);
                expect(download.fileName).toBe(fileName);
                expect(download.content).toBe(fileContent);
            });
        },
    );
});
