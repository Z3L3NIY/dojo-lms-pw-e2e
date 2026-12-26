// plan: specs/drafts.plan.md
import { messages } from "@data";
import { expect, test } from "@fixtures";

const draftTitle = "Чернетка розділу";

test.describe("A draft chapter in the lesson", () => {
    test.use({
        ignoredConsoleErrors: [
            [
                {
                    message: "status of 404",
                    url: /\/learn\/[^/]+\/[^/]+$/,
                    reason: "A draft chapter isn't found by a student",
                },
            ],
            { scope: "test" },
        ],
    });

    test(
        "[E2E-1105] An enrolled student's lessons skip a draft chapter",
        { tag: ["@e2e", "@drafts"] },
        async ({
            createEnrolledCourse,
            signedInStudent: _,
            coursePage,
            lessonPage,
        }) => {
            const course =
                await test.step("Create a course with a draft chapter between two published ones", () =>
                    createEnrolledCourse(
                        { title: "Перший" },
                        { title: draftTitle, published: false },
                        { title: "Третій" },
                    ));

            await test.step("Open the course page", async () => {
                await coursePage.openById(course.courseId);
                await expect(coursePage.locators.programmeItems).toHaveText([
                    "01 / Перший",
                    "02 / Третій",
                ]);
            });

            await test.step("Click `Перейти до навчання`", async () => {
                await coursePage.goToLearning();
                await expect(lessonPage.locators.heading).toHaveText("Перший");
                await expect(lessonPage.locators.chapterLinks).toHaveText([
                    "1. Перший",
                    "2. Третій",
                ]);
            });

            await test.step("Click `Наступний розділ →`", async () => {
                await lessonPage.goToNextChapter();
                await expect(lessonPage.locators.heading).toHaveText("Третій");
            });

            await test.step("Click `← Попередній розділ`", async () => {
                await lessonPage.goToPreviousChapter();
                await expect(lessonPage.locators.heading).toHaveText("Перший");
            });

            await test.step("Open the draft chapter's URL, `/learn/<courseId>/<draftChapterId>`", async () => {
                await lessonPage.openById(
                    course.courseId,
                    course.chapters[1].chapterId,
                );
                await expect(lessonPage.locators.heading).toHaveText(
                    messages.pageNotFound,
                );
                await expect(lessonPage.pageText(draftTitle)).toHaveCount(0);
            });
        },
    );
});
