// plan: specs/participants.plan.md
import { expect, test } from "@fixtures";
import { notes } from "./participants.data";

test.describe("Enrolling again after a revoke", () => {
    test(
        "[E2E-1409] Removed student enrols again and finds the progress on the dashboard",
        { tag: ["@e2e", "@participants"] },
        async ({
            createEnrolledCourse,
            markAsRead,
            adminApi,
            signedInStudent,
            coursePage,
            dashboardPage,
            lessonPage,
        }) => {
            const firstTitle = "Перший";
            const secondTitle = "Другий";

            const { courseId, title } =
                await test.step("Create a course, mark `Перший` as read and revoke the access", async () => {
                    const course = await createEnrolledCourse(
                        { title: firstTitle, notes },
                        { title: secondTitle, notes },
                    );
                    await markAsRead(course.chapters[0]);
                    await adminApi.enrolments.removeStudent(
                        course.courseId,
                        signedInStudent.email,
                    );
                    return course;
                });

            const card = dashboardPage.courseCard(title);

            await test.step("Open the course page", async () => {
                await coursePage.openById(courseId);
                await expect(coursePage.locators.enrolButton).toBeVisible();
                await expect(coursePage.chapterItem(firstTitle)).toBeVisible();
                await expect(coursePage.chapterItem(secondTitle)).toBeVisible();
                await expect(coursePage.chapterLink(firstTitle)).toHaveCount(0);
                await expect(coursePage.chapterLink(secondTitle)).toHaveCount(
                    0,
                );
            });

            await test.step("Click `Записатися на курс`", async () => {
                await coursePage.enrol();
                await expect(
                    coursePage.locators.goToLearningLink,
                ).toBeVisible();
            });

            await test.step("Open `/dashboard`", async () => {
                await dashboardPage.open();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 2",
                );
                await expect(card.locators.percent).toHaveText("50%");
            });

            await test.step("Click `Продовжити →` in the card", async () => {
                await card.continueLearning();
                await expect(
                    lessonPage.chapterHeading(secondTitle),
                ).toBeVisible();
            });

            await test.step("Click `1. Перший` in the block `Розділи`", async () => {
                await lessonPage.openChapterFromList(`1. ${firstTitle}`);
                await expect(lessonPage.locators.readMark).toBeVisible();
            });
        },
    );
});
