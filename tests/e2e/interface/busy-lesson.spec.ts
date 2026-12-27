// plan: specs/interface.plan.md
import type { Locator } from "@playwright/test";
import { yesNoQuiz } from "@data";
import { expect, test, type PageObjects } from "@fixtures";
import { answerText, busyText, taskText } from "./interface.data";

type LessonAction = {
    enterInput: () => Promise<void>;
    button: Locator;
    click: () => Promise<void>;
    result: Locator;
};

const lessonCases = [
    {
        testId: "E2E-1927",
        title: "A running homework submission isn't repeated",
        busyText,
        resultText: "Очікує перевірки",
        request: (lesson: string) => `${lesson}/homework`,
        action: ({ lessonPage }: PageObjects): LessonAction => ({
            enterInput: async () => {
                await lessonPage.openHomeworkTab();
                await lessonPage.enterAnswer(answerText);
            },
            button: lessonPage.locators.homeworkButtons,
            click: () => lessonPage.clickSubmitHomework(),
            result: lessonPage.homeworkText("Очікує перевірки"),
        }),
    },
    {
        testId: "E2E-1928",
        title: "A running quiz check isn't repeated",
        busyText: "Перевіряємо…",
        resultText: "✓ Правильно!",
        request: (lesson: string, quizId: string) =>
            `${lesson}/exercises/${quizId}/attempt`,
        action: ({ lessonPage }: PageObjects): LessonAction => {
            const card = lessonPage.exerciseCard(yesNoQuiz.title);
            return {
                enterInput: async () => {
                    await lessonPage.openExercisesTab();
                    await card.chooseOption("Так");
                },
                button: card.locators.submitButton,
                click: () => card.clickCheckAnswer(),
                result: card.locators.status,
            };
        },
    },
    {
        testId: "E2E-1929",
        title: "A running read mark isn't repeated",
        busyText,
        resultText: "✓ Конспект прочитано",
        request: (lesson: string) => `${lesson}/progress`,
        action: ({ lessonPage }: PageObjects): LessonAction => ({
            // The tab `Конспект` is open already, and there is nothing to enter
            enterInput: async () => {},
            button: lessonPage.locators.readMarkButton,
            click: () => lessonPage.attemptMarkAsRead(),
            result: lessonPage.locators.readMark,
        }),
    },
];

test.describe("A busy lesson action", () => {
    for (const row of lessonCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({
                createEnrolledCourse,
                signedInStudent: _,
                pageObjects,
                holdResponses,
                apiRequests,
            }) => {
                const {
                    courseId,
                    chapters: [{ chapterId, exercises }],
                } =
                    await test.step("Create a course with homework and a quiz and enrol the student", () =>
                        createEnrolledCourse({
                            homework: taskText,
                            exercises: [yesNoQuiz],
                        }));

                const [quizId = ""] = exercises.map(({ id }) => id);
                const path = row.request(
                    `/api/courses/${courseId}/chapters/${chapterId}`,
                    quizId,
                );
                const action = row.action(pageObjects);

                await test.step("Open the lesson and the tab, and do the input", async () => {
                    await pageObjects.lessonPage.openById(courseId, chapterId);
                    await action.enterInput();
                });

                const held =
                    await test.step("Hold the answer and click the button", async () => {
                        const hold = await holdResponses(path);
                        await action.click();
                        await expect(action.button).toHaveText(row.busyText);
                        await expect(action.button).toBeDisabled();
                        return hold;
                    });

                await test.step("Click the disabled button again", async () => {
                    await pageObjects.lessonPage.forceClick(action.button);
                });

                await test.step("Release the answer", async () => {
                    held.release();
                    await expect(action.result).toHaveText(row.resultText);
                    expect(
                        apiRequests.filter(
                            (request) => request === `POST ${path}`,
                        ),
                    ).toHaveLength(1);
                });
            },
        );
    }
});
