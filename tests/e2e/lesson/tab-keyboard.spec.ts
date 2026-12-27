// plan: specs/lesson.plan.md
import { sumExercise } from "@data";
import { expect, test } from "@fixtures";
import { homework, lessonVideoUrl, yesNoQuiz } from "./lesson.data";

test.describe("Lesson tabs with the keyboard", () => {
    test(
        "[E2E-1212] Arrow keys, Home and End move the focus without opening a tab",
        { tag: ["@e2e", "@lesson"] },
        async ({
            createEnrolledCourse,
            signedInStudent: _,
            stubVideoHost,
            lessonPage,
        }) => {
            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with a video, homework and a quiz and enrol the student", () =>
                    createEnrolledCourse({
                        video_url: lessonVideoUrl,
                        homework,
                        exercises: [yesNoQuiz],
                    }));

            const { notesTab, videoTab, homeworkTab, exercisesTab } =
                lessonPage.locators;

            await test.step("Open the lesson and move the focus to the tab `Конспект`", async () => {
                await stubVideoHost();
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.focusTab(notesTab);
                await expect(notesTab).toBeFocused();
                await expect(notesTab).toHaveAttribute("aria-selected", "true");

                await expect(
                    await lessonPage.controlledPanel(notesTab),
                ).toBeVisible();
                const videoPanel = await lessonPage.controlledPanel(videoTab);
                const homeworkPanel =
                    await lessonPage.controlledPanel(homeworkTab);
                const exercisesPanel =
                    await lessonPage.controlledPanel(exercisesTab);

                await expect(videoPanel).toBeAttached();
                await expect(videoPanel).toBeHidden();
                await expect(videoPanel).toBeEmpty();
                await expect(homeworkPanel).toBeAttached();
                await expect(homeworkPanel).toBeHidden();
                await expect(homeworkPanel).toBeEmpty();
                await expect(exercisesPanel).toBeAttached();
                await expect(exercisesPanel).toBeHidden();
                await expect(exercisesPanel).toBeEmpty();
            });

            await test.step("Press `ArrowRight`", async () => {
                await lessonPage.pressKey("ArrowRight");
                await expect(videoTab).toBeFocused();
                await expect(notesTab).toHaveAttribute("aria-selected", "true");
            });

            await test.step("Press `End`", async () => {
                await lessonPage.pressKey("End");
                await expect(exercisesTab).toBeFocused();
                await expect(notesTab).toHaveAttribute("aria-selected", "true");
            });

            await test.step("Press `ArrowRight`", async () => {
                await lessonPage.pressKey("ArrowRight");
                await expect(notesTab).toBeFocused();
            });

            await test.step("Press `ArrowLeft`", async () => {
                await lessonPage.pressKey("ArrowLeft");
                await expect(exercisesTab).toBeFocused();
            });

            await test.step("Press `Home`", async () => {
                await lessonPage.pressKey("Home");
                await expect(notesTab).toBeFocused();
                await expect(notesTab).toHaveAttribute("aria-selected", "true");
                await expect(lessonPage.locators.notesPanel).toBeVisible();
            });

            await test.step("Press `Shift+ArrowRight`, then `Control+End`", async () => {
                await lessonPage.pressKey("Shift+ArrowRight");
                await lessonPage.pressKey("Control+End");
                await expect(notesTab).toBeFocused();
                await expect(notesTab).toHaveAttribute("aria-selected", "true");
            });
        },
    );

    const openKeyCases = [
        {
            testId: "E2E-1213",
            title: "Enter opens the focused tab",
            key: "Enter",
        },
        {
            testId: "E2E-1214",
            title: "Space opens the focused tab",
            key: "Space",
        },
    ];

    for (const row of openKeyCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@lesson"] },
            async ({
                createEnrolledCourse,
                signedInStudent: _,
                lessonPage,
            }) => {
                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a course with homework and enrol the student", () =>
                        createEnrolledCourse({ homework }));

                const { notesTab, homeworkTab } = lessonPage.locators;

                await test.step("Open the lesson, move the focus to the tab `Конспект` and press `ArrowRight`", async () => {
                    await lessonPage.openById(courseId, chapterId);
                    await lessonPage.focusTab(notesTab);
                    await lessonPage.pressKey("ArrowRight");
                    await expect(homeworkTab).toBeFocused();
                    await expect(notesTab).toHaveAttribute(
                        "aria-selected",
                        "true",
                    );
                });

                await test.step(`Press \`${row.key}\``, async () => {
                    await lessonPage.pressKey(row.key);
                    await expect(homeworkTab).toHaveAttribute(
                        "aria-selected",
                        "true",
                    );
                    await expect(homeworkTab).toBeFocused();
                    await expect(
                        lessonPage.homeworkText(homework),
                    ).toBeVisible();
                    await expect(lessonPage.locators.notesPanel).toBeHidden();
                });
            },
        );
    }

    test(
        "[E2E-1215] Opening another tab discards unsent text, moving the focus doesn't",
        { tag: ["@e2e", "@lesson"] },
        async ({ createEnrolledCourse, signedInStudent: _, lessonPage }) => {
            const codeExercise = {
                ...sumExercise,
                starter: "function solve() {}",
            };
            const unsentAnswer = "Ненадіслана відповідь";
            const unsentCode = "// не надіслано";

            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with homework and two exercises and enrol the student", () =>
                    createEnrolledCourse({
                        homework,
                        exercises: [yesNoQuiz, codeExercise],
                    }));

            const { notesTab, homeworkTab, exercisesTab, answerInput } =
                lessonPage.locators;
            const quiz = lessonPage.exerciseCard(yesNoQuiz.title);
            const code = lessonPage.exerciseCard(codeExercise.title);

            await test.step("Open the lesson and the tab `ДЗ`, and type `Ненадіслана відповідь`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openHomeworkTab();
                await lessonPage.enterAnswer(unsentAnswer);
                await expect(answerInput).toHaveValue(unsentAnswer);
            });

            await test.step("Move the focus to the tab `ДЗ` and press `ArrowRight`, `Home`, `End` and `ArrowLeft`", async () => {
                await lessonPage.focusTab(homeworkTab);
                await lessonPage.pressKey("ArrowRight");
                await lessonPage.pressKey("Home");
                await lessonPage.pressKey("End");
                await lessonPage.pressKey("ArrowLeft");
                await expect(homeworkTab).toHaveAttribute(
                    "aria-selected",
                    "true",
                );
                await expect(answerInput).toHaveValue(unsentAnswer);
            });

            await test.step("Click the tab `Конспект`, then the tab `ДЗ`", async () => {
                await lessonPage.openNotesTab();
                await lessonPage.openHomeworkTab();
                await expect(answerInput).toHaveValue("");
            });

            await test.step("Click the tab `Вправи`, choose the radio `Ні` and replace the code", async () => {
                await lessonPage.openExercisesTab();
                await quiz.chooseOption("Ні");
                await code.enterCode(unsentCode);
                await expect(quiz.option("Ні")).toBeChecked();
                await expect(code.locators.codeInput).toHaveValue(unsentCode);
            });

            await test.step("Move the focus to the tab `Вправи` and press `ArrowRight`, `Home`, `End` and `ArrowLeft`", async () => {
                await lessonPage.focusTab(exercisesTab);
                await lessonPage.pressKey("ArrowRight");
                await lessonPage.pressKey("Home");
                await lessonPage.pressKey("End");
                await lessonPage.pressKey("ArrowLeft");
                await expect(exercisesTab).toHaveAttribute(
                    "aria-selected",
                    "true",
                );
                await expect(quiz.option("Ні")).toBeChecked();
                await expect(code.locators.codeInput).toHaveValue(unsentCode);
            });

            await test.step("Click the tab `Конспект`, then the tab `Вправи`", async () => {
                await lessonPage.openNotesTab();
                await expect(notesTab).toHaveAttribute("aria-selected", "true");
                await lessonPage.openExercisesTab();
                await expect(code.locators.codeInput).toHaveValue(
                    codeExercise.starter,
                );
                await expect(quiz.locators.options).toHaveCount(2);
                await expect(quiz.locators.checkedOptions).toHaveCount(0);
                await expect(quiz.locators.submitButton).toBeDisabled();
            });
        },
    );

    test(
        "[E2E-1216] Tab enters the tab list on the open tab and leaves it from any tab",
        { tag: ["@e2e", "@lesson"] },
        async ({ createEnrolledCourse, signedInStudent: _, lessonPage }) => {
            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with homework and enrol the student", () =>
                    createEnrolledCourse({ homework }));

            const { notesTab, markAsReadButton } = lessonPage.locators;

            await test.step("Open the lesson and move the focus to the tab `Конспект`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.focusTab(notesTab);
                await expect(notesTab).toBeFocused();
                await expect(notesTab).toHaveAttribute("aria-selected", "true");
            });

            await test.step("Press `ArrowRight`, then `Tab`", async () => {
                await lessonPage.pressKey("ArrowRight");
                await lessonPage.pressKey("Tab");
                await expect(markAsReadButton).toBeFocused();
            });

            await test.step("Press `Shift+Tab`", async () => {
                await lessonPage.pressKey("Shift+Tab");
                await expect(notesTab).toBeFocused();
            });

            await test.step("Press `ArrowRight`, then `Shift+Tab`", async () => {
                await lessonPage.pressKey("ArrowRight");
                await lessonPage.pressKey("Shift+Tab");
                await expect(
                    lessonPage.chapterLink("1. Перший розділ"),
                ).toBeFocused();
            });

            await test.step("Press `Tab`", async () => {
                await lessonPage.pressKey("Tab");
                await expect(notesTab).toBeFocused();
            });
        },
    );
});
