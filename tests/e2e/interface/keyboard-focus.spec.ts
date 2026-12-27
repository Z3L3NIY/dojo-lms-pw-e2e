// plan: specs/interface.plan.md
import type { Locator } from "@playwright/test";
import { yesNoQuiz } from "@data";
import { expect, test, type PageObjects } from "@fixtures";

type LessonAction = {
    enterInput: () => Promise<void>;
    button: Locator;
    result: Locator;
    buttonAfter: Locator;
};

const focusCases = [
    {
        testId: "E2E-1973",
        title: "The focus stays on the button after a quiz check",
        resultText: "✓ Правильно!",
        action: ({ lessonPage }: PageObjects): LessonAction => {
            const card = lessonPage.exerciseCard(yesNoQuiz.title);
            return {
                enterInput: async () => {
                    await lessonPage.openExercisesTab();
                    await card.chooseOption("Так");
                },
                button: card.locators.submitButton,
                result: card.locators.status,
                buttonAfter: card.locators.submitButton,
            };
        },
    },
    {
        testId: "E2E-1974",
        title: "The focus stays on the button after a read mark",
        resultText: "✓ Конспект прочитано",
        action: ({ lessonPage }: PageObjects): LessonAction => ({
            // The tab `Конспект` is open already, and there is nothing to enter
            enterInput: async () => {},
            button: lessonPage.locators.markAsReadButton,
            result: lessonPage.locators.readMark,
            buttonAfter: lessonPage.locators.undoReadButton,
        }),
    },
];

test.describe("The focus after a button is pressed", () => {
    for (const row of focusCases) {
        // Known issue B20: the focus is on the page body
        test.fail(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({
                createEnrolledCourse,
                signedInStudent: _,
                pageObjects,
            }) => {
                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a course with a quiz and enrol the student", () =>
                        createEnrolledCourse({ exercises: [yesNoQuiz] }));

                const action = row.action(pageObjects);

                await test.step("Open the lesson and the tab, and do the input", async () => {
                    await pageObjects.lessonPage.openById(courseId, chapterId);
                    await action.enterInput();
                });

                await test.step("Press Enter on the button", async () => {
                    await pageObjects.lessonPage.pressEnterOn(action.button);
                    await expect(action.result).toHaveText(row.resultText);
                    await expect(action.buttonAfter).toBeFocused();
                });
            },
        );
    }
});
