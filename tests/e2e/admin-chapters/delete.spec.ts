// plan: specs/admin-chapters.plan.md
import { messages, namedQuiz, quizExercise, seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("Deleting chapters and exercises", () => {
    test.use({ signedInAs: seededUsers.admin });

    test.describe("Chapter", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 404",
                        url: /\/admin\/courses\/[^/]+\/chapters\/[^/]+$/,
                        reason: "A deleted chapter has no admin page",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-1314] Admin deletes a chapter after the confirm, and the progress counts without it",
            { tag: ["@e2e", "@admin-chapters"] },
            async ({
                page,
                createEnrolledCourse,
                markAsRead,
                registeredStudent,
                openBrowserAs,
                adminCoursePage,
                adminChapterPage,
            }) => {
                const { courseId, title, chapterId } =
                    await test.step("Create a course with two chapters; the student reads the first one", async () => {
                        const course = await createEnrolledCourse(
                            { title: "Перший" },
                            { title: "Другий", exercises: [quizExercise] },
                        );
                        const [first, second] = course.chapters;
                        await markAsRead(first);
                        return {
                            courseId: course.courseId,
                            title: course.title,
                            chapterId: second.chapterId,
                        };
                    });

                const { dashboardPage } =
                    await openBrowserAs(registeredStudent);
                const card = dashboardPage.courseCard(title);
                const { links } = adminCoursePage.chapterList.locators;

                await test.step("Open the admin page of `Другий`", async () => {
                    await adminChapterPage.openById(courseId, chapterId);
                    await expect(adminChapterPage.locators.heading).toHaveText(
                        "Другий",
                    );
                });

                await test.step("As the student, open `/dashboard`", async () => {
                    await dashboardPage.open();
                    await expect(card.locators.completedChapters).toHaveText(
                        "Завершено розділів: 1 / 2",
                    );
                    await expect(card.locators.percent).toHaveText("50%");
                });

                await test.step("Click `Видалити розділ` and accept the confirm", async () => {
                    const confirmText =
                        await adminChapterPage.deleteChapterAndGetConfirmText(
                            courseId,
                            chapterId,
                        );
                    expect(confirmText).toBe(messages.deleteChapterConfirm);
                    await expect(page).toHaveURL(`/admin/courses/${courseId}`);
                    await expect(links).toHaveText(["Перший"]);
                });

                await test.step("As the student, reload the dashboard", async () => {
                    await dashboardPage.reload();
                    await expect(card.locators.statusBadge).toHaveText(
                        "Завершено",
                    );
                    await expect(card.locators.completedChapters).toHaveText(
                        "Завершено розділів: 1 / 1",
                    );
                    await expect(card.locators.percent).toHaveText("100%");
                });

                await test.step("Open the deleted chapter's admin page again", async () => {
                    await adminChapterPage.openById(courseId, chapterId);
                    await expect(adminChapterPage.locators.heading).toHaveText(
                        messages.pageNotFound,
                    );
                });
            },
        );
    });

    test(
        "[E2E-1315] Admin deletes an exercise after the confirm, and the other one keeps its result",
        { tag: ["@e2e", "@admin-chapters"] },
        async ({
            createEnrolledCourse,
            doChapterWork,
            registeredStudent,
            openBrowserAs,
            adminChapterPage,
        }) => {
            const first = adminChapterPage.exerciseEditor("Квіз один", "Тест");
            const second = adminChapterPage.exerciseEditor("Квіз два", "Тест");

            const { courseId, title, chapterId } =
                await test.step("Create a chapter with two quizzes; the student reads it and passes the first one", async () => {
                    const course = await createEnrolledCourse({
                        exercises: [
                            namedQuiz("Квіз один"),
                            namedQuiz("Квіз два"),
                        ],
                    });
                    const [chapter] = course.chapters;
                    // Only the first quiz is answered
                    await doChapterWork(
                        {
                            ...chapter,
                            exercises: chapter.exercises.slice(0, 1),
                        },
                        { read: true, quiz: "right" },
                    );
                    return {
                        courseId: course.courseId,
                        title: course.title,
                        chapterId: chapter.chapterId,
                    };
                });

            const { dashboardPage, lessonPage } =
                await openBrowserAs(registeredStudent);
            const card = dashboardPage.courseCard(title);

            await test.step("Open the admin chapter page", async () => {
                await adminChapterPage.openById(courseId, chapterId);
                await expect(
                    adminChapterPage.exercisesHeading(2),
                ).toBeVisible();
                await expect(second.locators.summary).toBeVisible();
            });

            await test.step("As the student, open `/dashboard`", async () => {
                await dashboardPage.open();
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 0 / 1",
                );
                await expect(card.locators.percent).toHaveText("0%");
            });

            await test.step("Expand `Квіз два · Тест`, click `Видалити вправу` and accept the confirm", async () => {
                await second.expand();
                const confirmText = await second.deleteAndGetConfirmText();
                expect(confirmText).toBe(messages.deleteExerciseConfirm);
                await expect(
                    adminChapterPage.exercisesHeading(1),
                ).toBeVisible();
                await expect(second.locators.root).toHaveCount(0);
                await expect(first.locators.summary).toBeVisible();
            });

            await test.step("As the student, reload the dashboard", async () => {
                await dashboardPage.reload();
                await expect(card.locators.statusBadge).toHaveText("Завершено");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 1",
                );
                await expect(card.locators.percent).toHaveText("100%");
            });

            await test.step("As the student, open the lesson and the tab `Вправи`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await expect(lessonPage.locators.exerciseHeadings).toHaveText([
                    "Квіз один",
                ]);
                await expect(
                    lessonPage.exerciseCard("Квіз один").locators.passedMark,
                ).toBeVisible();
            });
        },
    );
});
