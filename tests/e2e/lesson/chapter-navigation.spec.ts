// plan: specs/lesson.plan.md
import { expect, test } from "@fixtures";
import { homework } from "./lesson.data";

test.describe("Chapter navigation", () => {
    test(
        "[E2E-1221] Student opens a chapter from the chapter list",
        { tag: ["@e2e", "@lesson"] },
        async ({
            page,
            createEnrolledCourse,
            signedInStudent: _,
            lessonPage,
        }) => {
            const {
                courseId,
                chapters: [first, , third],
            } =
                await test.step("Create a course with three chapters and enrol the student", () =>
                    createEnrolledCourse(
                        {
                            title: "Перший",
                            notes: "Конспект першого",
                            homework,
                        },
                        { title: "Другий" },
                        { title: "Третій", notes: "Конспект третього" },
                    ));

            const {
                heading,
                notesTab,
                homeworkTab,
                currentChapterLink,
                nextChapterLink,
                previousChapterLink,
            } = lessonPage.locators;

            await test.step("Open the lesson of `Перший`", async () => {
                await lessonPage.openById(courseId, first.chapterId);
                await expect(heading).toHaveText("Перший");
                await expect(nextChapterLink).toBeVisible();
                await expect(previousChapterLink).toBeHidden();
                await expect(currentChapterLink).toHaveText(["1. Перший"]);
            });

            await test.step("Click the tab `ДЗ`", async () => {
                await lessonPage.openHomeworkTab();
                await expect(homeworkTab).toHaveAttribute(
                    "aria-selected",
                    "true",
                );
            });

            await test.step("Click `3. Третій` in the chapter list", async () => {
                await lessonPage.openChapterFromList("3. Третій");
                await expect(page).toHaveURL(
                    `/learn/${courseId}/${third.chapterId}`,
                );
                await expect(heading).toHaveText("Третій");
                await expect(notesTab).toHaveAttribute("aria-selected", "true");
                await expect(
                    lessonPage.noteText("Конспект третього"),
                ).toBeVisible();
                await expect(currentChapterLink).toHaveText(["3. Третій"]);
            });

            await test.step("Click `1. Перший` in the chapter list", async () => {
                await lessonPage.openChapterFromList("1. Перший");
                await expect(heading).toHaveText("Перший");
                await expect(
                    lessonPage.noteText("Конспект першого"),
                ).toBeVisible();
                await expect(currentChapterLink).toHaveText(["1. Перший"]);
            });
        },
    );

    test(
        "[E2E-1222] The last chapter leads to the results",
        { tag: ["@e2e", "@lesson"] },
        async ({
            page,
            createEnrolledCourse,
            signedInStudent: _,
            lessonPage,
            dashboardPage,
        }) => {
            const {
                courseId,
                chapters: [, second],
            } =
                await test.step("Create a course with two chapters and enrol the student", () =>
                    createEnrolledCourse(
                        { title: "Перший" },
                        { title: "Другий" },
                    ));

            await test.step("Open the lesson of `Другий`", async () => {
                await lessonPage.openById(courseId, second.chapterId);
                await expect(
                    lessonPage.locators.previousChapterLink,
                ).toBeVisible();
                await expect(lessonPage.locators.resultsLink).toBeVisible();
                await expect(lessonPage.locators.nextChapterLink).toBeHidden();
            });

            await test.step("Click `До результатів →`", async () => {
                await lessonPage.goToResults();
                await expect(page).toHaveURL("/dashboard");
                await expect(dashboardPage.locators.heading).toBeVisible();
            });
        },
    );
});
