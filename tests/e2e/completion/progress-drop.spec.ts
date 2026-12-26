// plan: specs/completion.plan.md
import { homeworkTask, quizExercise } from "@data";
import { expect, test } from "@fixtures";

test.describe("Progress that drops", () => {
    test(
        "[E2E-1022] Publishing a new chapter lowers the progress",
        { tag: ["@e2e", "@completion"] },
        async ({
            createEnrolledCourse,
            markAsRead,
            adminApi,
            signedInStudent: _,
            dashboardPage,
        }) => {
            const course =
                await test.step("Create a course and complete it", async () => {
                    const created = await createEnrolledCourse({
                        title: "Перший",
                    });
                    await markAsRead(created.chapters[0]);
                    return created;
                });

            const card = dashboardPage.courseCard(course.title);
            const newTitle = "Другий";

            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(card.locators.statusBadge).toHaveText("Завершено");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 1",
                );
                await expect(card.locators.percent).toHaveText("100%");
            });

            const chapterId =
                await test.step("As the admin, add a draft chapter, and reload the page", async () => {
                    const id = await adminApi.chapters.createChapter(
                        course.courseId,
                        { title: newTitle, published: false },
                    );
                    await dashboardPage.reload();
                    await expect(card.locators.statusBadge).toHaveText(
                        "Завершено",
                    );
                    await expect(card.locators.completedChapters).toHaveText(
                        "Завершено розділів: 1 / 1",
                    );
                    await expect(card.locators.percent).toHaveText("100%");
                    return id;
                });

            await test.step("As the admin, publish that chapter, and reload the page", async () => {
                await adminApi.chapters.updateChapter(
                    course.courseId,
                    chapterId,
                    {
                        title: newTitle,
                        notes: "",
                        video_url: "",
                        homework: "",
                        published: true,
                    },
                );
                await dashboardPage.reload();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 2",
                );
                await expect(card.locators.percent).toHaveText("50%");
            });
        },
    );

    test(
        "[E2E-1023] Adding an exercise lowers the progress until it is passed",
        { tag: ["@e2e", "@completion"] },
        async ({
            createEnrolledCourse,
            markAsRead,
            adminApi,
            studentApi,
            signedInStudent: _,
            dashboardPage,
        }) => {
            const course =
                await test.step("Create a course with two chapters and complete it", async () => {
                    const created = await createEnrolledCourse(
                        { title: "Перший" },
                        { title: "Другий" },
                    );
                    await markAsRead(...created.chapters);
                    return created;
                });

            const { chapterId } = course.chapters[1];
            const card = dashboardPage.courseCard(course.title);

            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(card.locators.statusBadge).toHaveText("Завершено");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 2 / 2",
                );
                await expect(card.locators.percent).toHaveText("100%");
            });

            const exerciseId =
                await test.step("As the admin, add a quiz to the second chapter, and reload the page", async () => {
                    const id = await adminApi.exercises.createExercise(
                        course.courseId,
                        chapterId,
                        quizExercise,
                    );
                    await dashboardPage.reload();
                    await expect(card.locators.statusBadge).toHaveText(
                        "У процесі",
                    );
                    await expect(card.locators.completedChapters).toHaveText(
                        "Завершено розділів: 1 / 2",
                    );
                    await expect(card.locators.percent).toHaveText("50%");
                    return id;
                });

            await test.step("As the student, answer the quiz correctly, and reload the page", async () => {
                await studentApi.exercises.attemptExercise(
                    course.courseId,
                    chapterId,
                    exerciseId,
                    { answer: quizExercise.answer },
                );
                await dashboardPage.reload();
                await expect(card.locators.statusBadge).toHaveText("Завершено");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 2 / 2",
                );
                await expect(card.locators.percent).toHaveText("100%");
            });
        },
    );

    test(
        "[E2E-1024] Returning accepted homework lowers the progress",
        { tag: ["@e2e", "@completion"] },
        async ({
            createEnrolledCourse,
            doChapterWork,
            adminApi,
            studentApi,
            signedInStudent: _,
            dashboardPage,
        }) => {
            const course =
                await test.step("Create a course with homework and complete it", async () => {
                    const created = await createEnrolledCourse({
                        homework: homeworkTask,
                    });
                    await doChapterWork(created.chapters[0], {
                        read: true,
                        homework: "accepted",
                    });
                    return created;
                });

            const card = dashboardPage.courseCard(course.title);

            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(card.locators.statusBadge).toHaveText("Завершено");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 1",
                );
                await expect(card.locators.percent).toHaveText("100%");
            });

            await test.step("As the admin, return the homework for revision with a comment, and reload the page", async () => {
                const { chapterId } = course.chapters[0];
                await adminApi.homework.reviewHomework(
                    course.courseId,
                    await studentApi.chapters.getSubmissionId(
                        course.courseId,
                        chapterId,
                    ),
                    { status: "REVISION", feedback: "Додайте тести" },
                );
                await dashboardPage.reload();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 0 / 1",
                );
                await expect(card.locators.percent).toHaveText("0%");
            });
        },
    );

    test(
        "[E2E-1025] Undoing the read mark lowers the progress",
        { tag: ["@e2e", "@completion"] },
        async ({
            createEnrolledCourse,
            markAsRead,
            signedInStudent: _,
            dashboardPage,
            lessonPage,
            page,
        }) => {
            const course =
                await test.step("Create a course with two chapters and complete it", async () => {
                    const created = await createEnrolledCourse(
                        { title: "Перший" },
                        { title: "Другий" },
                    );
                    await markAsRead(...created.chapters);
                    return created;
                });

            const card = dashboardPage.courseCard(course.title);

            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(card.locators.statusBadge).toHaveText("Завершено");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 2 / 2",
                );
                await expect(card.locators.percent).toHaveText("100%");
            });

            await test.step("Click `Продовжити →` on the card, which opens the first chapter", async () => {
                await card.continueLearning();
                await expect(page).toHaveURL(
                    `/learn/${course.courseId}/${course.chapters[0].chapterId}`,
                );
                await expect(lessonPage.locators.undoReadButton).toBeVisible();
                await expect(lessonPage.locators.readMark).toBeVisible();
            });

            await test.step("Click `Скасувати позначку прочитання`", async () => {
                await lessonPage.undoReadMark();
                await expect(
                    lessonPage.locators.markAsReadButton,
                ).toBeVisible();
                await expect(lessonPage.locators.readMark).toBeHidden();
            });

            await test.step("Click the link `← Моє навчання`", async () => {
                await lessonPage.goToDashboard();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 2",
                );
                await expect(card.locators.percent).toHaveText("50%");
            });
        },
    );
});
