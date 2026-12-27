// plan: specs/interface.plan.md
import { seededUsers, yesNoQuiz } from "@data";
import { expect, test, type PageObjects } from "@fixtures";
import { answerText, phoneViewport, taskText } from "./interface.data";

type Course = { courseId: string; chapterId: string; studentName: string };

const adminCases = [
    {
        testId: "E2E-1949",
        title: "Admin course page fits a phone",
        /** Opens the page and all its collapsed blocks. */
        open: async (
            { adminCoursePage }: PageObjects,
            { courseId, studentName }: Course,
        ) => {
            await adminCoursePage.openById(courseId);
            await adminCoursePage.openNewChapter();
            const review = adminCoursePage.homeworkReview(
                studentName,
                "Перший розділ",
            );
            await review.expand();
            await expect(review.locators.saveButton).toBeVisible();
            await expect(
                adminCoursePage.newChapterForm.locators.titleInput,
            ).toBeVisible();
        },
    },
    {
        testId: "E2E-1950",
        title: "Chapter editor fits a phone",
        open: async (
            { adminChapterPage }: PageObjects,
            { courseId, chapterId }: Course,
        ) => {
            await adminChapterPage.openById(courseId, chapterId);
            const editor = adminChapterPage.exerciseEditor(
                yesNoQuiz.title,
                "Тест",
            );
            await editor.expand();
            await adminChapterPage.newExercise.expand();
            await expect(editor.locators.saveButton).toBeVisible();
            await expect(
                adminChapterPage.newExercise.locators.addButton,
            ).toBeVisible();
        },
    },
];

test.describe("Admin pages at phone width", () => {
    test.use({ signedInAs: seededUsers.admin, viewport: phoneViewport });

    for (const row of adminCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({
                createCourseWithWork,
                registeredStudent,
                pageObjects,
            }) => {
                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a course with a file and a participant's homework", () =>
                        createCourseWithWork(answerText, {
                            homework: taskText,
                            exercises: [yesNoQuiz],
                        }));

                const { adminCoursePage } = pageObjects;
                const { header } = adminCoursePage;

                await test.step("Open the page and all its collapsed blocks", async () => {
                    await row.open(pageObjects, {
                        courseId,
                        chapterId,
                        studentName: registeredStudent.name,
                    });
                    await expect
                        .poll(() => adminCoursePage.horizontalOverflow())
                        .toBeLessThanOrEqual(0);
                    // The header scrolls away with the page at this width
                    await adminCoursePage.scrollToTop();
                    await expect(header.locators.brandLink).toBeInViewport({
                        ratio: 1,
                    });
                    await expect(header.locators.coursesLink).toBeInViewport({
                        ratio: 1,
                    });
                    await expect(header.locators.dashboardLink).toBeInViewport({
                        ratio: 1,
                    });
                    await expect(
                        header.locators.manageCoursesLink,
                    ).toBeInViewport({ ratio: 1 });
                    await expect(header.locators.signOutButton).toBeInViewport({
                        ratio: 1,
                    });
                });
            },
        );
    }
});
