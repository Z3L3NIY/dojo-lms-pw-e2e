// plan: specs/admin-chapters.plan.md
import { messages, seededUsers } from "@data";
import { expect, test } from "@fixtures";
import { exampleStarter } from "./admin-chapters.data";

const exerciseTitle = "Тестова вправа";
const exercisePrompt = "Умова вправи";

const rejected400 = {
    message: "status of 400",
    url: /\/api\/courses\/[^/]+\/chapters\/[^/]+\/exercises$/,
    reason: "Invalid exercise input is rejected with 400",
};

test.describe("Adding exercises", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-1305] Admin adds a quiz, and a student passes it",
        { tag: ["@e2e", "@admin-chapters"] },
        async ({
            createEnrolledCourse,
            registeredStudent,
            openBrowserAs,
            adminChapterPage,
        }) => {
            const { newExercise } = adminChapterPage;
            const fields = {
                title: "Довжина масиву",
                prompt: "Яке значення має [4, 0, 8].length?",
                options: '["2", "3", "8"]',
                answer: "1",
            };
            const added = adminChapterPage.exerciseEditor(fields.title, "Тест");

            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with a chapter and enrol a student", () =>
                    createEnrolledCourse({}));

            await test.step("Open the admin chapter page", async () => {
                await adminChapterPage.openById(courseId, chapterId);
                await expect(
                    adminChapterPage.exercisesHeading(0),
                ).toBeVisible();
            });

            await test.step("Expand `Нова вправа`", async () => {
                await newExercise.expand();
                await expect(newExercise.locators.selectedType).toHaveText(
                    "Тест",
                );
            });

            await test.step("Fill the title, the task, the options and the right answer, and click `Додати вправу`", async () => {
                await newExercise.fill(fields);
                await newExercise.add();
                await expect(newExercise.locators.savedStatus).toHaveText(
                    "Збережено",
                );
                await expect(
                    adminChapterPage.exercisesHeading(1),
                ).toBeVisible();
                await expect(added.locators.summary).toBeVisible();
                await expect(added.locators.root).not.toHaveAttribute("open");
                await expect(newExercise.locators.root).toHaveAttribute("open");
                await expect(newExercise.locators.titleInput).toHaveValue(
                    fields.title,
                );
                await expect(newExercise.locators.promptInput).toHaveValue(
                    fields.prompt,
                );
                await expect(newExercise.locators.optionsInput).toHaveValue(
                    fields.options,
                );
                await expect(newExercise.locators.answerInput).toHaveValue(
                    fields.answer,
                );
            });

            await test.step("Reload the page and expand `Довжина масиву · Тест`", async () => {
                await adminChapterPage.reload();
                await added.expand();
                await expect(added.locators.titleInput).toHaveValue(
                    fields.title,
                );
                await expect(added.locators.promptInput).toHaveValue(
                    fields.prompt,
                );
                // The stored JSON has no spaces after the commas
                await expect(added.locators.optionsInput).toHaveValue(
                    '["2","3","8"]',
                );
                await expect(added.locators.answerInput).toHaveValue(
                    fields.answer,
                );
            });

            const { lessonPage } = await openBrowserAs(registeredStudent);
            const quiz = lessonPage.exerciseCard(fields.title);

            await test.step("As the student, open the lesson and the tab `Вправи`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await expect(quiz.locators.root).toContainText(fields.prompt);
                await expect(quiz.locators.options).toHaveCount(3);
                await expect(quiz.option("2")).toBeVisible();
                await expect(quiz.option("3")).toBeVisible();
                await expect(quiz.option("8")).toBeVisible();
                await expect(quiz.locators.checkedOptions).toHaveCount(0);
            });

            await test.step("As the student, check `3` and click `Перевірити відповідь`", async () => {
                await quiz.chooseOption("3");
                await quiz.checkAnswer();
                await expect(quiz.locators.status).toHaveText("✓ Правильно!");
                await expect(quiz.locators.passedMark).toBeVisible();
            });
        },
    );

    test(
        "[E2E-1306] Admin adds a JavaScript exercise, and a student gets its starter code and passes its tests",
        { tag: ["@e2e", "@admin-chapters"] },
        async ({
            createEnrolledCourse,
            registeredStudent,
            openBrowserAs,
            adminChapterPage,
        }) => {
            const { newExercise } = adminChapterPage;
            const title = "Сума елементів";
            const starter = "function solve(numbers) {\n  return 0;\n}";

            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with a chapter and enrol a student", () =>
                    createEnrolledCourse({}));

            await test.step("Open the admin chapter page", async () => {
                await adminChapterPage.openById(courseId, chapterId);
                await expect(
                    adminChapterPage.exercisesHeading(0),
                ).toBeVisible();
            });

            await test.step("Expand `Нова вправа`, fill the JavaScript exercise and click `Додати вправу`", async () => {
                const added = adminChapterPage.exerciseEditor(
                    title,
                    "JavaScript",
                );
                await newExercise.expand();
                await newExercise.fill({
                    title,
                    type: "JavaScript",
                    prompt: "Поверніть суму чисел у масиві numbers.",
                    starter,
                    tests: '[{"input": [[2, 3, 4]], "expected": 9}, {"input": [[]], "expected": 0}]',
                });
                await newExercise.add();
                await expect(newExercise.locators.savedStatus).toHaveText(
                    "Збережено",
                );
                await expect(
                    adminChapterPage.exercisesHeading(1),
                ).toBeVisible();
                await expect(added.locators.summary).toBeVisible();
                await expect(added.locators.root).not.toHaveAttribute("open");
            });

            const { lessonPage } = await openBrowserAs(registeredStudent);
            const task = lessonPage.exerciseCard(title);

            await test.step("As the student, open the lesson and the tab `Вправи`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openExercisesTab();
                await expect(task.locators.codeInput).toHaveValue(starter);
            });

            await test.step("As the student, replace the code with a `solve` that returns the sum and click `Запустити тести`", async () => {
                await task.enterCode(
                    "function solve(numbers) {\n  return numbers.reduce((sum, n) => sum + n, 0);\n}",
                );
                await task.runTests();
                await expect(task.locators.status).toHaveText(
                    "✓ Тест 1\n✓ Тест 2",
                );
                await expect(task.locators.passedMark).toBeVisible();
            });
        },
    );

    const brokenJsonCases = [
        {
            testId: "E2E-1307",
            title: "Broken options JSON sends nothing",
            field: "optionsInput",
            value: '["Один",',
            change: { options: '["Один",' },
            alert: messages.invalidOptionsJson,
        },
        {
            testId: "E2E-1308",
            title: "Broken tests JSON sends nothing",
            field: "testsInput",
            value: "[{",
            change: { tests: "[{" },
            alert: messages.invalidTestsJson,
        },
    ] as const;

    for (const row of brokenJsonCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@admin-chapters"] },
            async ({ createCourse, adminChapterPage, apiRequests }) => {
                const { newExercise } = adminChapterPage;

                const {
                    courseId,
                    chapters: [{ chapterId }],
                } = await test.step("Create a course with a chapter", () =>
                    createCourse({}));

                await test.step("Open the admin chapter page and expand `Нова вправа`", async () => {
                    await adminChapterPage.openById(courseId, chapterId);
                    await newExercise.expand();
                    await expect(
                        adminChapterPage.exercisesHeading(0),
                    ).toBeVisible();
                });

                await test.step("Fill the title, the task and the broken field, and click `Додати вправу`", async () => {
                    await newExercise.fill({
                        title: exerciseTitle,
                        prompt: exercisePrompt,
                        ...row.change,
                    });
                    await newExercise.add();
                    await expect(newExercise.locators.errorMessage).toHaveText(
                        row.alert,
                    );
                    expect(apiRequests).toEqual([]);
                    await expect(newExercise.locators.titleInput).toHaveValue(
                        exerciseTitle,
                    );
                    await expect(newExercise.locators.promptInput).toHaveValue(
                        exercisePrompt,
                    );
                    await expect(newExercise.locators[row.field]).toHaveValue(
                        row.value,
                    );
                    await expect(
                        adminChapterPage.exercisesHeading(0),
                    ).toBeVisible();
                });
            },
        );
    }

    test.describe("Rejected input", () => {
        test.use({
            ignoredConsoleErrors: [[rejected400], { scope: "test" }],
        });

        test(
            "[E2E-1309] A quiz that the server rejects keeps the form filled, and can be corrected",
            { tag: ["@e2e", "@admin-chapters"] },
            async ({ createCourse, adminChapterPage }) => {
                const { newExercise } = adminChapterPage;
                const title = "Один варіант";

                const {
                    courseId,
                    chapters: [{ chapterId }],
                } = await test.step("Create a course with a chapter", () =>
                    createCourse({}));

                await test.step("Open the admin chapter page and expand `Нова вправа`", async () => {
                    await adminChapterPage.openById(courseId, chapterId);
                    await newExercise.expand();
                    await expect(
                        adminChapterPage.exercisesHeading(0),
                    ).toBeVisible();
                });

                await test.step("Fill the form with one option and click `Додати вправу`", async () => {
                    await newExercise.fill({
                        title,
                        prompt: exercisePrompt,
                        options: '["Один"]',
                    });
                    await newExercise.add();
                    await expect(newExercise.locators.errorMessage).toHaveText(
                        messages.quizOptionsRule,
                    );
                    await expect(newExercise.locators.titleInput).toHaveValue(
                        title,
                    );
                    await expect(newExercise.locators.promptInput).toHaveValue(
                        exercisePrompt,
                    );
                    await expect(newExercise.locators.optionsInput).toHaveValue(
                        '["Один"]',
                    );
                    await expect(
                        adminChapterPage.exercisesHeading(0),
                    ).toBeVisible();
                });

                await test.step("Fill the options with two and click `Додати вправу`", async () => {
                    await newExercise.fill({ options: '["Один", "Два"]' });
                    await newExercise.add();
                    await expect(newExercise.locators.savedStatus).toHaveText(
                        "Збережено",
                    );
                    await expect(newExercise.locators.errorMessage).toHaveCount(
                        0,
                    );
                    await expect(
                        adminChapterPage.exercisesHeading(1),
                    ).toBeVisible();
                });
            },
        );

        const overLimitCases = [
            {
                testId: "E2E-1324",
                title: "Exercise title over 180 characters shows an error",
                change: { title: "a".repeat(181) },
                error: messages.titleTooLong,
            },
            {
                testId: "E2E-1325",
                title: "Exercise task over 10000 characters shows an error",
                change: { prompt: "a".repeat(10001) },
                error: messages.promptTooLong,
            },
            {
                testId: "E2E-1326",
                title: "Starter code over 20000 characters shows an error",
                change: { starter: "a".repeat(20001) },
                error: messages.starterTooLong,
            },
        ];

        for (const row of overLimitCases) {
            // B7 in known-issues.md: the form cuts longer input without a message
            test.fail(
                `[${row.testId}] ${row.title}`,
                { tag: ["@e2e", "@admin-chapters"] },
                async ({ createCourse, adminChapterPage }) => {
                    const { newExercise } = adminChapterPage;

                    const {
                        courseId,
                        chapters: [{ chapterId }],
                    } = await test.step("Create a course with a chapter", () =>
                        createCourse({}));

                    await test.step("Open the admin chapter page and expand `Нова вправа`", async () => {
                        await adminChapterPage.openById(courseId, chapterId);
                        await newExercise.expand();
                        await expect(
                            adminChapterPage.exercisesHeading(0),
                        ).toBeVisible();
                    });

                    await test.step("Fill the title, the task and the field from the table, and click `Додати вправу`", async () => {
                        await newExercise.fill({
                            title: exerciseTitle,
                            prompt: exercisePrompt,
                            ...row.change,
                        });
                        await newExercise.add();
                        await expect(
                            newExercise.locators.errorMessage,
                        ).toHaveText(row.error);
                        await expect(
                            adminChapterPage.exercisesHeading(0),
                        ).toBeVisible();
                    });
                },
            );
        }
    });

    test(
        "[E2E-1328] Clearing the example starter code saves it empty",
        { tag: ["@e2e", "@admin-chapters"] },
        async ({ createCourse, adminChapterPage }) => {
            const { newExercise } = adminChapterPage;
            const title = "Без заготовки";

            const {
                courseId,
                chapters: [{ chapterId }],
            } = await test.step("Create a course with a chapter", () =>
                createCourse({}));

            await test.step("Open the admin chapter page and expand `Нова вправа`", async () => {
                await adminChapterPage.openById(courseId, chapterId);
                await newExercise.expand();
                await expect(
                    adminChapterPage.exercisesHeading(0),
                ).toBeVisible();
                await expect(newExercise.locators.starterInput).toHaveValue(
                    exampleStarter,
                );
            });

            await test.step("Fill the title and the task, select `JavaScript`, clear the starter code and click `Додати вправу`", async () => {
                await newExercise.fill({
                    title,
                    type: "JavaScript",
                    prompt: exercisePrompt,
                    starter: "",
                });
                await newExercise.add();
                await expect(newExercise.locators.savedStatus).toHaveText(
                    "Збережено",
                );
                await expect(
                    adminChapterPage.exercisesHeading(1),
                ).toBeVisible();
            });

            await test.step("Reload the page and expand `Без заготовки · JavaScript`", async () => {
                const editor = adminChapterPage.exerciseEditor(
                    title,
                    "JavaScript",
                );
                await adminChapterPage.reload();
                await editor.expand();
                await expect(editor.locators.starterInput).toHaveValue("");
            });
        },
    );
});
