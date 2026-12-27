// plan: specs/lesson.plan.md
import { quizExercise } from "@data";
import { expect, test } from "@fixtures";
import { homework, lessonVideoUrl } from "./lesson.data";

test.describe("Tabs for the chapter's materials", () => {
    const tabCases = [
        {
            testId: "E2E-1207",
            title: "A chapter with no materials has one tab",
            chapter: {},
            tabs: ["Конспект"],
        },
        {
            testId: "E2E-1208",
            title: "A video adds the video tab",
            chapter: { video_url: lessonVideoUrl },
            tabs: ["Конспект", "Відео"],
        },
        {
            testId: "E2E-1209",
            title: "Homework adds the homework tab",
            chapter: { homework },
            tabs: ["Конспект", "ДЗ"],
        },
        {
            testId: "E2E-1210",
            title: "An exercise adds the exercises tab",
            chapter: { exercises: [quizExercise] },
            tabs: ["Конспект", "Вправи"],
        },
        {
            testId: "E2E-1211",
            title: "All materials give four tabs in order",
            chapter: {
                video_url: lessonVideoUrl,
                homework,
                exercises: [quizExercise],
            },
            tabs: ["Конспект", "Відео", "ДЗ", "Вправи"],
        },
    ];

    for (const row of tabCases) {
        test(
            `[${row.testId}] ${row.title}`,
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
                    await test.step("Create a course with the materials and enrol the student", () =>
                        createEnrolledCourse(row.chapter));

                await test.step("Open the lesson", async () => {
                    await stubVideoHost();
                    await lessonPage.openById(courseId, chapterId);
                    await expect(lessonPage.locators.tabs).toHaveText(row.tabs);
                    await expect(lessonPage.locators.notesTab).toHaveAttribute(
                        "aria-selected",
                        "true",
                    );
                });
            },
        );
    }
});
