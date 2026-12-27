// plan: specs/interface.plan.md
import { sumExercise, textFile, yesNoQuiz } from "@data";
import { expect, test } from "@fixtures";
import { phoneViewport, taskText } from "./interface.data";

test.describe("The lesson at phone width", () => {
    test.use({ viewport: phoneViewport });

    test(
        "[E2E-1948] Every lesson tab fits a phone",
        { tag: ["@e2e", "@interface"] },
        async ({
            createEnrolledCourse,
            adminApi,
            signedInStudent: _,
            stubVideoHost,
            lessonPage,
        }) => {
            const fileName = "notes.txt";
            const { header, locators } = lessonPage;

            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with every material and a file, and enrol the student", async () => {
                    const course = await createEnrolledCourse({
                        notes: "Конспект уроку",
                        video_url: "https://video.example.test/a.mp4",
                        homework: taskText,
                        exercises: [yesNoQuiz, sumExercise],
                    });
                    await adminApi.attachments.uploadAttachment(
                        course.courseId,
                        textFile(fileName),
                    );
                    return course;
                });

            const expectToFit = () =>
                expect
                    .poll(() => lessonPage.horizontalOverflow())
                    .toBeLessThanOrEqual(0);

            await test.step("Open the lesson", async () => {
                await stubVideoHost();
                await lessonPage.openById(courseId, chapterId);
                await expect(locators.notesPanel).toBeVisible();
                await expectToFit();
                await expect(header.locators.brandLink).toBeInViewport({
                    ratio: 1,
                });
                await expect(header.locators.coursesLink).toBeInViewport({
                    ratio: 1,
                });
                await expect(header.locators.dashboardLink).toBeInViewport({
                    ratio: 1,
                });
                await expect(header.locators.signOutButton).toBeInViewport({
                    ratio: 1,
                });
                await expect(lessonPage.courseFileLink(fileName)).toBeVisible();
            });

            await test.step("Open the tab `Відео`", async () => {
                await lessonPage.openVideoTab();
                await expect(locators.videoPlayer).toBeVisible();
                await expectToFit();
            });

            await test.step("Open the tab `ДЗ`", async () => {
                await lessonPage.openHomeworkTab();
                await expect(locators.answerInput).toBeVisible();
                await expectToFit();
            });

            await test.step("Open the tab `Вправи`", async () => {
                await lessonPage.openExercisesTab();
                await expect(
                    lessonPage.exerciseCard(sumExercise.title).locators
                        .codeInput,
                ).toBeVisible();
                await expectToFit();
            });
        },
    );

    // Known issue B19: a long word without spaces makes the page scroll sideways
    test.fail(
        "[E2E-1972] A long file name doesn't widen the lesson",
        { tag: ["@e2e", "@interface"] },
        async ({
            createEnrolledFileLesson,
            signedInStudent: _,
            lessonPage,
        }) => {
            const fileName = `${"a".repeat(56)}.txt`;

            const { courseId, chapterId } =
                await test.step("Create a course with the file and enrol the student", () =>
                    createEnrolledFileLesson(textFile(fileName)));

            await test.step("Open the lesson", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(lessonPage.courseFileLink(fileName)).toBeVisible();
                await expect
                    .poll(() => lessonPage.horizontalOverflow())
                    .toBeLessThanOrEqual(0);
            });
        },
    );
});
