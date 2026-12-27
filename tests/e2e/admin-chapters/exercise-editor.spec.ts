// plan: specs/admin-chapters.plan.md
import { namedQuiz, quizExercise, seededUsers } from "@data";
import { expect, test } from "@fixtures";
import { exampleStarter, taskWithoutStarter } from "./admin-chapters.data";

test.describe("Changing exercises", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-1310] Saving a changed exercise resets the student's result and the course's completion",
        { tag: ["@e2e", "@admin-chapters"] },
        async ({
            createEnrolledCourse,
            doChapterWork,
            registeredStudent,
            openBrowserAs,
            adminChapterPage,
        }) => {
            const editor = adminChapterPage.exerciseEditor(
                quizExercise.title,
                "Тест",
            );
            const prompt = "Оберіть варіант Б";

            const { courseId, chapterId, title } =
                await test.step("Create a course with a quiz; the student reads the chapter and passes the quiz", async () => {
                    const course = await createEnrolledCourse({
                        exercises: [quizExercise],
                    });
                    const [chapter] = course.chapters;
                    await doChapterWork(chapter, {
                        read: true,
                        quiz: "right",
                    });
                    return {
                        courseId: course.courseId,
                        chapterId: chapter.chapterId,
                        title: course.title,
                    };
                });

            const { dashboardPage, lessonPage } =
                await openBrowserAs(registeredStudent);
            const card = dashboardPage.courseCard(title);
            const quiz = lessonPage.exerciseCard(quizExercise.title);

            await test.step("Open the admin chapter page", async () => {
                await adminChapterPage.openById(courseId, chapterId);
                await expect(editor.locators.summary).toBeVisible();
            });

            await test.step("As the student, open `/dashboard`", async () => {
                await dashboardPage.open();
                await expect(card.locators.statusBadge).toHaveText("Завершено");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 1",
                );
                await expect(card.locators.percent).toHaveText("100%");
            });

            await test.step("Expand `Квіз · Тест`, fill `Умова` with `Оберіть варіант Б` and click `Зберегти вправу`", async () => {
                await editor.expand();
                await editor.fill({ prompt });
                await editor.save();
                await expect(editor.locators.savedStatus).toHaveText(
                    "Збережено",
                );
            });

            await test.step("As the student, reload the dashboard", async () => {
                await dashboardPage.reload();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 0 / 1",
                );
                await expect(card.locators.percent).toHaveText("0%");
            });

            await test.step("As the student, open `/learn/<courseId>/<chapterId>`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(lessonPage.locators.readMark).toBeVisible();
            });

            await test.step("As the student, open the tab `Вправи`", async () => {
                await lessonPage.openExercisesTab();
                await expect(quiz.locators.root).toContainText(prompt);
                await expect(quiz.locators.passedMark).toBeHidden();
                await expect(quiz.locators.checkedOptions).toHaveCount(0);
            });
        },
    );

    const starterCases = [
        {
            testId: "E2E-1311",
            title: "An exercise without starter code stays empty",
            exercise: taskWithoutStarter,
            shown: "",
        },
        {
            testId: "E2E-1312",
            title: "The editor shows the author's own starter code",
            exercise: {
                ...taskWithoutStarter,
                starter: "function solve(numbers) {}",
            },
            shown: "function solve(numbers) {}",
        },
    ];

    for (const row of starterCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@admin-chapters"] },
            async ({
                createEnrolledCourse,
                registeredStudent,
                openBrowserAs,
                adminChapterPage,
            }) => {
                const editor = adminChapterPage.exerciseEditor(
                    row.exercise.title,
                    "JavaScript",
                );
                const { newExercise } = adminChapterPage;

                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a course with a JavaScript exercise and enrol a student", () =>
                        createEnrolledCourse({ exercises: [row.exercise] }));

                await test.step("Open the admin chapter page and expand `Задача · JavaScript`", async () => {
                    await adminChapterPage.openById(courseId, chapterId);
                    await editor.expand();
                    await expect(editor.locators.starterInput).toHaveValue(
                        row.shown,
                    );
                });

                await test.step("Click `Зберегти вправу` without changing anything", async () => {
                    await editor.save();
                    await expect(editor.locators.savedStatus).toHaveText(
                        "Збережено",
                    );
                });

                await test.step("Reload the page and expand `Задача · JavaScript`", async () => {
                    await adminChapterPage.reload();
                    await editor.expand();
                    await expect(editor.locators.starterInput).toHaveValue(
                        row.shown,
                    );
                });

                await test.step("Expand `Нова вправа`", async () => {
                    await newExercise.expand();
                    await expect(newExercise.locators.starterInput).toHaveValue(
                        exampleStarter,
                    );
                });

                await test.step("As the student, open the lesson and the tab `Вправи`", async () => {
                    const { lessonPage } =
                        await openBrowserAs(registeredStudent);
                    await lessonPage.openById(courseId, chapterId);
                    await lessonPage.openExercisesTab();
                    await expect(
                        lessonPage.exerciseCard(row.exercise.title).locators
                            .codeInput,
                    ).toHaveValue(row.shown);
                });
            },
        );
    }

    test(
        "[E2E-1313] Admin reorders exercises, a student gets the new order and keeps the result",
        { tag: ["@e2e", "@admin-chapters"] },
        async ({
            createEnrolledLesson,
            studentApi,
            registeredStudent,
            openBrowserAs,
            adminChapterPage,
        }) => {
            const { exerciseList } = adminChapterPage;
            const { titles } = exerciseList.locators;

            const { courseId, chapterId } =
                await test.step("Create a chapter with three quizzes; the student passes the first one", async () => {
                    const lesson = await createEnrolledLesson(
                        namedQuiz("Квіз один"),
                        namedQuiz("Квіз два"),
                        namedQuiz("Квіз три"),
                    );
                    await studentApi.exercises.attemptExercise(
                        lesson.courseId,
                        lesson.chapterId,
                        lesson.exerciseIds[0],
                        { answer: quizExercise.answer },
                    );
                    return lesson;
                });

            await test.step("Open the admin chapter page", async () => {
                await adminChapterPage.openById(courseId, chapterId);
                await expect(
                    adminChapterPage.exercisesHeading(3),
                ).toBeVisible();
                await expect(titles).toHaveText([
                    "1. Квіз один",
                    "2. Квіз два",
                    "3. Квіз три",
                ]);
                await expect(exerciseList.upButton("Квіз один")).toHaveCount(0);
                await expect(exerciseList.downButton("Квіз три")).toHaveCount(
                    0,
                );
            });

            await test.step("Click `↑ Квіз три`", async () => {
                await exerciseList.moveUp("Квіз три");
                await expect(titles).toHaveText([
                    "1. Квіз один",
                    "2. Квіз три",
                    "3. Квіз два",
                ]);
            });

            await test.step("Click `↓ Квіз один`", async () => {
                await exerciseList.moveDown("Квіз один");
                await expect(titles).toHaveText([
                    "1. Квіз три",
                    "2. Квіз один",
                    "3. Квіз два",
                ]);
            });

            await test.step("Reload the page", async () => {
                await adminChapterPage.reload();
                await expect(titles).toHaveText([
                    "1. Квіз три",
                    "2. Квіз один",
                    "3. Квіз два",
                ]);
                await expect(
                    adminChapterPage.locators.exerciseSummaries,
                ).toHaveText([
                    "Квіз три · Тест",
                    "Квіз один · Тест",
                    "Квіз два · Тест",
                    "Нова вправа",
                ]);
            });

            await test.step("As the student, open the lesson and the tab `Вправи`", async () => {
                const { lessonPage } = await openBrowserAs(registeredStudent);
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await expect(lessonPage.locators.exerciseHeadings).toHaveText([
                    "Квіз три",
                    "Квіз один",
                    "Квіз два",
                ]);
                await expect(
                    lessonPage.exerciseCard("Квіз один").locators.passedMark,
                ).toBeVisible();
                await expect(
                    lessonPage.exerciseCard("Квіз три").locators.passedMark,
                ).toBeHidden();
                await expect(
                    lessonPage.exerciseCard("Квіз два").locators.passedMark,
                ).toBeHidden();
            });
        },
    );

    // B8 in known-issues.md: every successful save resets the results
    test.fail(
        "[E2E-1327] Saving an exercise with only its options reformatted keeps the student's result",
        { tag: ["@e2e", "@admin-chapters"] },
        async ({
            createEnrolledLesson,
            studentApi,
            registeredStudent,
            openBrowserAs,
            adminChapterPage,
        }) => {
            const editor = adminChapterPage.exerciseEditor(
                quizExercise.title,
                "Тест",
            );
            const rightOption = "Варіант Б";

            const { courseId, chapterId } =
                await test.step("Create a chapter with a quiz; the student passes it", async () => {
                    const lesson = await createEnrolledLesson(quizExercise);
                    await studentApi.exercises.attemptExercise(
                        lesson.courseId,
                        lesson.chapterId,
                        lesson.exerciseIds[0],
                        { answer: quizExercise.answer },
                    );
                    return lesson;
                });

            const { lessonPage } = await openBrowserAs(registeredStudent);
            const quiz = lessonPage.exerciseCard(quizExercise.title);

            await test.step("As the student, open the lesson and the tab `Вправи`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await expect(quiz.locators.passedMark).toBeVisible();
                await expect(quiz.option(rightOption)).toBeChecked();
            });

            await test.step("As the admin, put each option on its own line and click `Зберегти вправу`", async () => {
                await adminChapterPage.openById(courseId, chapterId);
                await editor.expand();
                await editor.fill({
                    options: JSON.stringify(quizExercise.options, null, 2),
                });
                await editor.save();
                await expect(editor.locators.savedStatus).toHaveText(
                    "Збережено",
                );
            });

            await test.step("As the student, reload the lesson and open the tab `Вправи`", async () => {
                await lessonPage.reload();
                await lessonPage.openExercisesTab();
                await expect(quiz.locators.passedMark).toBeVisible();
                await expect(quiz.option(rightOption)).toBeChecked();
            });
        },
    );
});
