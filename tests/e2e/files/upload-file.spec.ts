// plan: specs/files.plan.md
import {
    fileOfSize,
    maxFileSize,
    messages,
    seededUsers,
    textFile,
} from "@data";
import { expect, test } from "@fixtures";

const fileName = "material.txt";

const rejectedInForm = [
    {
        testId: "E2E-1502",
        title: "Empty file is rejected in the form",
        fileName: "empty.txt",
        size: 0,
    },
    {
        testId: "E2E-1503",
        title: "File of 5 MiB and 1 byte is rejected in the form",
        fileName: "too-large.txt",
        size: maxFileSize + 1,
    },
];

test.describe("Uploading a file on the admin course page", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-1501] Admin uploads a file, and an enrolled student finds it in every lesson",
        { tag: ["@e2e", "@files"] },
        async ({
            createEnrolledCourse,
            registeredStudent,
            openBrowserAs,
            adminCoursePage,
        }) => {
            const {
                courseId,
                chapters: [first],
            } =
                await test.step("Create a course with two chapters and an enrolled student", () =>
                    createEnrolledCourse(
                        { title: "Перший" },
                        { title: "Другий" },
                    ));

            const { lessonPage } = await openBrowserAs(registeredStudent);
            const { locators } = adminCoursePage;

            await test.step("As the student, open `/learn/<courseId>/<chapterId>` of `Перший`", async () => {
                await lessonPage.openById(courseId, first.chapterId);
                await expect(lessonPage.locators.heading).toHaveText("Перший");
                await expect(
                    lessonPage.locators.courseFilesHeading,
                ).toBeHidden();
            });

            await test.step("As the admin, open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(locators.materialsSection).toBeVisible();
                await expect(locators.fileItems).toHaveCount(0);
            });

            await test.step("Choose `material.txt` with the content `material` in `Файл до 5 MB` and click `Додати файл`", async () => {
                await adminCoursePage.addFile(textFile(fileName));
                await expect(locators.fileItems).toHaveCount(1);
                await expect(adminCoursePage.fileLink(fileName)).toBeVisible();
                await expect(locators.deleteFileButtons).toHaveCount(1);
                await expect(locators.fileInput).toHaveValue("");
            });

            await test.step("Reload the page", async () => {
                await adminCoursePage.reload();
                await expect(adminCoursePage.fileLink(fileName)).toBeVisible();
            });

            await test.step("As the student, reload the lesson", async () => {
                await lessonPage.reload();
                await expect(
                    lessonPage.locators.courseFilesHeading,
                ).toBeVisible();
                await expect(lessonPage.courseFileLink(fileName)).toBeVisible();
            });

            await test.step("As the student, click `2. Другий` in the block `Розділи`", async () => {
                await lessonPage.openChapterFromList("2. Другий");
                await expect(lessonPage.locators.heading).toHaveText("Другий");
                await expect(lessonPage.courseFileLink(fileName)).toBeVisible();
            });
        },
    );

    for (const row of rejectedInForm) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@files"] },
            async ({ createCourse, adminCoursePage, apiRequests }) => {
                const { courseId } = await test.step("Create a course", () =>
                    createCourse());

                const { locators } = adminCoursePage;

                await test.step("Open the admin course page", async () => {
                    await adminCoursePage.openById(courseId);
                    await expect(locators.materialsSection).toBeVisible();
                    await expect(locators.fileItems).toHaveCount(0);
                });

                await test.step("Choose the file from the table in `Файл до 5 MB` and click `Додати файл`", async () => {
                    await adminCoursePage.addFile(
                        fileOfSize(row.fileName, row.size),
                    );
                    await expect(locators.fileError).toHaveText(
                        messages.fileSizeLimit,
                    );
                    expect(apiRequests).toEqual([]);
                    await expect(locators.addFileButton).toBeEnabled();
                    await expect(locators.fileItems).toHaveCount(0);
                });

                await test.step("Choose `material.txt` with the content `material` instead, and click `Додати файл`", async () => {
                    await adminCoursePage.addFile(textFile(fileName));
                    await expect(
                        adminCoursePage.fileLink(fileName),
                    ).toBeVisible();
                    await expect(locators.fileItems).toHaveCount(1);
                });
            },
        );
    }

    test(
        "[E2E-1504] A file of exactly 5 MiB is uploaded",
        { tag: ["@e2e", "@files"] },
        async ({ createCourse, adminCoursePage }) => {
            const { courseId } = await test.step("Create a course", () =>
                createCourse());

            const { locators } = adminCoursePage;

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(locators.materialsSection).toBeVisible();
                await expect(locators.fileItems).toHaveCount(0);
            });

            await test.step("Choose `full.zip` of 5 242 880 bytes in `Файл до 5 MB` and click `Додати файл`", async () => {
                await adminCoursePage.addFile(
                    fileOfSize("full.zip", maxFileSize),
                );
                await expect(
                    adminCoursePage.fileLink("full.zip"),
                ).toBeVisible();
                await expect(locators.fileError).toHaveCount(0);
            });
        },
    );

    test(
        "[E2E-1509] Files are listed by name in character code order",
        { tag: ["@e2e", "@files"] },
        async ({
            createEnrolledFileLesson,
            registeredStudent,
            openBrowserAs,
            adminCoursePage,
        }) => {
            const { courseId, chapterId } =
                await test.step("Create a course with three files and an enrolled student", () =>
                    createEnrolledFileLesson(
                        textFile("Конспект.txt"),
                        textFile("a-first.md"),
                        textFile("ONE.PNG"),
                    ));

            const { lessonPage } = await openBrowserAs(registeredStudent);

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(adminCoursePage.locators.fileLinks).toHaveText([
                    "ONE.PNG",
                    "a-first.md",
                    "Конспект.txt",
                ]);
            });

            await test.step("As the student, open `/learn/<courseId>/<chapterId>`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(lessonPage.locators.courseFileLinks).toHaveText([
                    "ONE.PNG ↓",
                    "a-first.md ↓",
                    "Конспект.txt ↓",
                ]);
            });
        },
    );

    test.describe("A file type that isn't allowed", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 400",
                        url: "/attachments",
                        reason: "A file type that isn't allowed is rejected with 400",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-1505] A file type that isn't allowed shows the server's error and adds nothing",
            { tag: ["@e2e", "@files"] },
            async ({ createCourse, adminCoursePage }) => {
                const { courseId } = await test.step("Create a course", () =>
                    createCourse());

                const { locators } = adminCoursePage;

                await test.step("Open the admin course page", async () => {
                    await adminCoursePage.openById(courseId);
                    await expect(locators.materialsSection).toBeVisible();
                    await expect(locators.fileItems).toHaveCount(0);
                });

                await test.step("Choose `tool.exe` with the content `material` in `Файл до 5 MB` and click `Додати файл`", async () => {
                    await adminCoursePage.addFile(textFile("tool.exe"));
                    await expect(locators.fileError).toHaveText(
                        messages.fileTypeNotAllowed,
                    );
                    await expect(locators.fileInput).toHaveValue(/tool\.exe$/);
                    await expect(locators.addFileButton).toBeEnabled();
                    await expect(locators.fileItems).toHaveCount(0);
                });

                await test.step("Reload the page", async () => {
                    await adminCoursePage.reload();
                    await expect(locators.materialsSection).toBeVisible();
                    await expect(locators.fileItems).toHaveCount(0);
                });
            },
        );
    });
});
