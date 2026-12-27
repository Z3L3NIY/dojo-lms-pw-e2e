// plan: specs/admin-chapters.plan.md
import { messages, seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("Chapters on the admin course page", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-1301] Admin adds a chapter, fills it in and publishes it, and a student gets it",
        { tag: ["@e2e", "@admin-chapters"] },
        async ({
            page,
            createEnrolledCourse,
            registeredStudent,
            openBrowserAs,
            stubVideoHost,
            adminCoursePage,
            adminChapterPage,
        }) => {
            const title = "Повний розділ";
            const notes = "## Підзаголовок\n\nРядок **жирний**.";
            const videoUrl = "https://video.example.test/a.mp4";
            const homework = "Напишіть **тест**.";
            const { chapterForm } = adminChapterPage;

            const { courseId, student } =
                await test.step("Create a published course without chapters, enrol a student and stub the video host", async () => {
                    const course = await createEnrolledCourse();
                    const student = await openBrowserAs(registeredStudent);
                    await stubVideoHost(student);
                    return { courseId: course.courseId, student };
                });

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(
                    adminCoursePage.locators.chaptersSection,
                ).toBeVisible();
                await expect(adminCoursePage.locators.chapterItems).toHaveCount(
                    0,
                );
            });

            const chapterId =
                await test.step("Expand `Новий розділ`, fill `Назва розділу` with `Повний розділ`, leave `Опубліковано` unticked and click `Створити розділ`", async () => {
                    await adminCoursePage.openNewChapter();
                    const id = await adminCoursePage.createChapter(
                        courseId,
                        title,
                        false,
                    );
                    await expect(page).toHaveURL(
                        `/admin/courses/${courseId}/chapters/${id}`,
                    );
                    await expect(adminChapterPage.locators.heading).toHaveText(
                        title,
                    );
                    await expect(chapterForm.locators.notesInput).toHaveValue(
                        "",
                    );
                    await expect(chapterForm.locators.videoInput).toHaveValue(
                        "",
                    );
                    await expect(
                        chapterForm.locators.homeworkInput,
                    ).toHaveValue("");
                    await expect(
                        chapterForm.locators.publishedCheckbox,
                    ).not.toBeChecked();
                    await expect(
                        adminChapterPage.exercisesHeading(0),
                    ).toBeVisible();
                    return id;
                });

            await test.step("Fill the notes, the video link and the homework, tick `Опубліковано` and click `Зберегти розділ`", async () => {
                await chapterForm.fill({
                    notes,
                    video_url: videoUrl,
                    homework,
                    published: true,
                });
                await chapterForm.save();
                await expect(chapterForm.locators.savedStatus).toHaveText(
                    "Збережено",
                );
            });

            await test.step("Reload the page", async () => {
                await adminChapterPage.reload();
                await expect(chapterForm.locators.notesInput).toHaveValue(
                    notes,
                );
                await expect(chapterForm.locators.videoInput).toHaveValue(
                    videoUrl,
                );
                await expect(chapterForm.locators.homeworkInput).toHaveValue(
                    homework,
                );
                await expect(
                    chapterForm.locators.publishedCheckbox,
                ).toBeChecked();
            });

            const { lessonPage } = student;

            await test.step("As the student, open `/learn/<courseId>/<chapterId>`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(lessonPage.locators.tabs).toHaveText([
                    "Конспект",
                    "Відео",
                    "ДЗ",
                ]);
                await expect(lessonPage.locators.notesHeadings).toHaveText(
                    "Підзаголовок",
                );
                await expect(lessonPage.locators.notesBoldText).toHaveText(
                    "жирний",
                );
            });

            await test.step("As the student, open the tab `Відео`", async () => {
                await lessonPage.openVideoTab();
                await expect(lessonPage.locators.videoLink).toHaveAttribute(
                    "href",
                    videoUrl,
                );
            });

            await test.step("As the student, open the tab `ДЗ`", async () => {
                await lessonPage.openHomeworkTab();
                await expect(
                    lessonPage.homeworkText("Напишіть тест."),
                ).toBeVisible();
                await expect(
                    lessonPage.locators.submitHomeworkButton,
                ).toBeVisible();
            });
        },
    );

    test(
        "[E2E-1302] Admin reorders chapters, and a student gets the new order",
        { tag: ["@e2e", "@admin-chapters"] },
        async ({
            createEnrolledCourse,
            registeredStudent,
            openBrowserAs,
            adminCoursePage,
        }) => {
            const { chapterList } = adminCoursePage;
            const { links } = chapterList.locators;

            const { courseId } =
                await test.step("Create a published course with three chapters", () =>
                    createEnrolledCourse(
                        { title: "Перший" },
                        { title: "Другий" },
                        { title: "Третій" },
                    ));

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(links).toHaveText(["Перший", "Другий", "Третій"]);
                await expect(chapterList.upButton("Перший")).toHaveCount(0);
                await expect(chapterList.downButton("Третій")).toHaveCount(0);
            });

            await test.step("Click `↑ Третій`", async () => {
                await chapterList.moveUp("Третій");
                await expect(links).toHaveText(["Перший", "Третій", "Другий"]);
            });

            await test.step("Click `↓ Перший`", async () => {
                await chapterList.moveDown("Перший");
                await expect(links).toHaveText(["Третій", "Перший", "Другий"]);
            });

            await test.step("Reload the page", async () => {
                await adminCoursePage.reload();
                await expect(links).toHaveText(["Третій", "Перший", "Другий"]);
                await expect(chapterList.upButton("Третій")).toHaveCount(0);
                await expect(chapterList.downButton("Другий")).toHaveCount(0);
            });

            const student = await openBrowserAs(registeredStudent);
            const { coursePage, lessonPage } = student;

            await test.step("As the student, open `/courses/<courseId>`", async () => {
                await coursePage.openById(courseId);
                await expect(coursePage.locators.programmeItems).toHaveText([
                    "01 / Третій",
                    "02 / Перший",
                    "03 / Другий",
                ]);
            });

            await test.step("As the student, click `Перейти до навчання`", async () => {
                await coursePage.goToLearning();
                await expect(lessonPage.locators.heading).toHaveText("Третій");
                await expect(lessonPage.locators.chapterLinks).toHaveText([
                    "1. Третій",
                    "2. Перший",
                    "3. Другий",
                ]);
                await expect(lessonPage.locators.currentChapterLink).toHaveText(
                    "1. Третій",
                );
            });

            await test.step("As the student, click `Наступний розділ →`", async () => {
                await lessonPage.goToNextChapter();
                await expect(lessonPage.locators.heading).toHaveText("Перший");
            });
        },
    );

    test.describe("Too long title", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 400",
                        url: /\/api\/courses\/[^/]+\/chapters$/,
                        reason: "A title over the limit is rejected with 400",
                    },
                ],
                { scope: "test" },
            ],
        });

        // B7 in known-issues.md: the form cuts longer input without a message
        test.fail(
            "[E2E-1323] A title over 180 characters in the new-chapter form shows an error",
            { tag: ["@e2e", "@admin-chapters"] },
            async ({ page, createCourse, adminCoursePage }) => {
                const { newChapterForm } = adminCoursePage;

                const { courseId } =
                    await test.step("Create a published course without chapters", () =>
                        createCourse());

                await test.step("Open the admin course page", async () => {
                    await adminCoursePage.openById(courseId);
                    await expect(
                        adminCoursePage.locators.chaptersSection,
                    ).toBeVisible();
                    await expect(
                        adminCoursePage.locators.chapterItems,
                    ).toHaveCount(0);
                });

                await test.step("Expand `Новий розділ`, fill `Назва розділу` with 181 characters and click `Створити розділ`", async () => {
                    await adminCoursePage.openNewChapter();
                    await newChapterForm.create("a".repeat(181), false);
                    await expect(
                        newChapterForm.locators.errorMessage,
                    ).toHaveText(messages.titleTooLong);
                    await expect(page).toHaveURL(`/admin/courses/${courseId}`);
                });

                await test.step("Reload the page", async () => {
                    await adminCoursePage.reload();
                    await expect(
                        adminCoursePage.locators.chaptersSection,
                    ).toBeVisible();
                    await expect(
                        adminCoursePage.locators.chapterItems,
                    ).toHaveCount(0);
                });
            },
        );
    });
});
