// plan: specs/interface.plan.md
import type { Locator } from "@playwright/test";
import { messages, sumExercise, yesNoQuiz } from "@data";
import { expect, test, type PageObjects } from "@fixtures";
import { abortedRequest, answerText, taskText } from "./interface.data";

/** The IDs of the lesson and of its two exercises. */
type Ids = { lesson: string; quizId: string; codeId: string };

type LessonAction = {
    enterInput: () => Promise<void>;
    button: Locator;
    errorMessage: Locator;
    result: Locator;
    click: () => Promise<void>;
    expectInput: () => Promise<void>;
};

const solution = "function solve(a, b) { return a + b; }";

const lessonCases = [
    {
        testId: "E2E-1905",
        title: "Homework answer survives a network error",
        buttonName: "Надіслати роботу",
        resultText: "Очікує перевірки",
        request: ({ lesson }: Ids) => `${lesson}/homework`,
        action: ({ lessonPage }: PageObjects): LessonAction => ({
            enterInput: async () => {
                await lessonPage.openHomeworkTab();
                await lessonPage.enterAnswer(answerText);
            },
            button: lessonPage.locators.submitHomeworkButton,
            errorMessage: lessonPage.locators.homeworkPanelError,
            result: lessonPage.homeworkText("Очікує перевірки"),
            click: () => lessonPage.clickSubmitHomework(),
            expectInput: () =>
                expect(lessonPage.locators.answerInput).toHaveValue(answerText),
        }),
    },
    {
        testId: "E2E-1906",
        title: "JavaScript code survives a network error",
        buttonName: "Запустити тести",
        resultText: "✓ Тест 1",
        request: ({ lesson, codeId }: Ids) =>
            `${lesson}/exercises/${codeId}/attempt`,
        action: ({ lessonPage }: PageObjects): LessonAction => {
            const card = lessonPage.exerciseCard(sumExercise.title);
            return {
                enterInput: async () => {
                    await lessonPage.openExercisesTab();
                    await card.enterCode(solution);
                },
                button: card.locators.submitButton,
                errorMessage: card.locators.errorMessage,
                result: card.locators.status,
                click: () => card.clickRunTests(),
                expectInput: () =>
                    expect(card.locators.codeInput).toHaveValue(solution),
            };
        },
    },
    {
        testId: "E2E-1907",
        title: "Quiz choice survives a network error",
        buttonName: "Перевірити відповідь",
        resultText: "✓ Правильно!",
        request: ({ lesson, quizId }: Ids) =>
            `${lesson}/exercises/${quizId}/attempt`,
        action: ({ lessonPage }: PageObjects): LessonAction => {
            const card = lessonPage.exerciseCard(yesNoQuiz.title);
            return {
                enterInput: async () => {
                    await lessonPage.openExercisesTab();
                    await card.chooseOption("Так");
                },
                button: card.locators.submitButton,
                errorMessage: card.locators.errorMessage,
                result: card.locators.status,
                click: () => card.clickCheckAnswer(),
                expectInput: () => expect(card.option("Так")).toBeChecked(),
            };
        },
    },
    {
        testId: "E2E-1908",
        title: "Read mark can be repeated on a network error",
        buttonName: "Позначити як прочитане",
        resultText: "✓ Конспект прочитано",
        request: ({ lesson }: Ids) => `${lesson}/progress`,
        action: ({ lessonPage }: PageObjects): LessonAction => ({
            // The tab `Конспект` is open already, and there is nothing to enter
            enterInput: async () => {},
            button: lessonPage.locators.markAsReadButton,
            errorMessage: lessonPage.locators.readMarkError,
            result: lessonPage.locators.readMark,
            click: () => lessonPage.attemptMarkAsRead(),
            expectInput: async () => {},
        }),
    },
];

test.describe("No response in the lesson", () => {
    test.use({
        ignoredConsoleErrors: [
            [abortedRequest(/\/(homework|attempt|progress)$/)],
            { scope: "test" },
        ],
    });

    for (const row of lessonCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({
                createEnrolledCourse,
                signedInStudent: _,
                pageObjects,
                abortRequests,
            }) => {
                const {
                    courseId,
                    chapters: [{ chapterId, exercises }],
                } =
                    await test.step("Create a course with homework and two exercises and enrol the student", () =>
                        createEnrolledCourse({
                            homework: taskText,
                            exercises: [yesNoQuiz, sumExercise],
                        }));

                const [quizId = "", codeId = ""] = exercises.map(
                    ({ id }) => id,
                );
                const action = row.action(pageObjects);

                await test.step("Open the lesson and the tab, and do the input", async () => {
                    await pageObjects.lessonPage.openById(courseId, chapterId);
                    await action.enterInput();
                });

                const aborted =
                    await test.step("Make the request get no response, and click the button", async () => {
                        const requests = await abortRequests(
                            "POST",
                            row.request({
                                lesson: `/api/courses/${courseId}/chapters/${chapterId}`,
                                quizId,
                                codeId,
                            }),
                        );
                        await action.click();
                        await expect(action.errorMessage).toHaveText(
                            messages.networkError,
                        );
                        await expect(action.button).toBeEnabled();
                        await expect(action.button).toHaveText(row.buttonName);
                        await action.expectInput();
                        await expect(action.result).toBeHidden();
                        return requests;
                    });

                await test.step("Restore the network and click the button again", async () => {
                    aborted.restore();
                    await action.click();
                    await expect(action.result).toHaveText(row.resultText);
                    await expect(action.errorMessage).toBeHidden();
                });
            },
        );
    }
});
