// plan: specs/interface.plan.md
import { createCourseData, seededUsers, textFile } from "@data";
import { expect, test } from "@fixtures";
import { busyText } from "./interface.data";

test.describe("A busy admin form", () => {
    test.use({ signedInAs: seededUsers.admin });

    const isCreateCourse = (request: string) => request === "POST /api/courses";

    test(
        "[E2E-1930] A running course isn't added twice",
        { tag: ["@e2e", "@interface"] },
        async ({
            adminCoursesPage,
            holdResponses,
            apiRequests,
            cleanup,
            page,
        }) => {
            const { title } = createCourseData();
            const form = adminCoursesPage.newCourseForm;
            const { submitButton } = form.locators;

            await test.step("Open `/admin/courses` and type a title", async () => {
                await adminCoursesPage.open();
                await form.fill({ title });
            });

            const held =
                await test.step("Hold the answer and click `Створити курс`", async () => {
                    const hold = await holdResponses("/api/courses");
                    await form.clickCreate();
                    await expect(submitButton).toHaveText(busyText);
                    await expect(submitButton).toBeDisabled();
                    return hold;
                });

            await test.step("Click the disabled button again", async () => {
                await adminCoursesPage.forceClick(submitButton);
            });

            await test.step("Release the answer", async () => {
                const courseId = await adminCoursesPage.getCourseIdAfter(
                    held.release,
                );
                cleanup.addCourse(courseId);
                await expect(page).toHaveURL(`/admin/courses/${courseId}`);
                expect(apiRequests.filter(isCreateCourse)).toHaveLength(1);
            });
        },
    );

    // Known issue B21: the upload button doesn't show `Зачекайте…`
    test.fail(
        "[E2E-1931] A running upload isn't repeated",
        { tag: ["@e2e", "@interface"] },
        async ({
            createCourse,
            adminCoursePage,
            holdResponses,
            apiRequests,
        }) => {
            const fileName = "second.txt";
            const { uploadButton } = adminCoursePage.locators;

            const { courseId } =
                await test.step("Create a course without chapters", () =>
                    createCourse());

            const path = `/api/courses/${courseId}/attachments`;

            await test.step("Open the course page and choose `second.txt`", async () => {
                await adminCoursePage.openById(courseId);
                await adminCoursePage.chooseFile(textFile(fileName));
            });

            const held =
                await test.step("Hold the answer and click `Додати файл`", async () => {
                    const hold = await holdResponses(path);
                    await adminCoursePage.clickAddFile();
                    await expect(uploadButton).toBeDisabled();
                    await expect(uploadButton).toHaveText(busyText);
                    return hold;
                });

            await test.step("Click the disabled button again", async () => {
                await adminCoursePage.forceClick(uploadButton);
            });

            await test.step("Release the answer", async () => {
                held.release();
                await expect(adminCoursePage.fileLink(fileName)).toHaveCount(1);
                expect(
                    apiRequests.filter((request) => request === `POST ${path}`),
                ).toHaveLength(1);
            });
        },
    );

    // Known issue B18: the button is enabled again before the course's page opens
    test.fail(
        "[E2E-1970] A new course can't be added twice before its page opens",
        { tag: ["@e2e", "@interface"] },
        async ({
            adminCoursesPage,
            holdResponses,
            apiRequests,
            cleanup,
            page,
        }) => {
            const { title } = createCourseData();
            const form = adminCoursesPage.newCourseForm;
            const { submitButton } = form.locators;

            await test.step("Open `/admin/courses` and type a title", async () => {
                await adminCoursesPage.open();
                await form.fill({ title });
            });

            const { held, courseId } =
                await test.step("Hold the new course's page, click `Створити курс` and wait for the answer", async () => {
                    // The new course's ID isn't known yet
                    const hold = await holdResponses(
                        /^\/admin\/courses\/[^/]+$/,
                    );
                    const id = await adminCoursesPage.getCourseIdAfter(() =>
                        form.clickCreate(),
                    );
                    cleanup.addCourse(id);
                    // The app asks for the page only after it has handled the answer
                    await expect
                        .poll(() => hold.heldPaths)
                        .toContain(`/admin/courses/${id}`);
                    await expect(page).toHaveURL("/admin/courses");
                    await expect(submitButton).toHaveText(busyText);
                    await expect(submitButton).toBeDisabled();
                    return { held: hold, courseId: id };
                });

            await test.step("Click the disabled button again", async () => {
                await adminCoursesPage.forceClick(submitButton);
            });

            await test.step("Release the page", async () => {
                held.release();
                await expect(page).toHaveURL(`/admin/courses/${courseId}`);
                expect(apiRequests.filter(isCreateCourse)).toHaveLength(1);
            });
        },
    );
});
