// plan: specs/enrolment.plan.md
import { createCourseData, seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("Course page for the admin", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-0606] Admin is offered to go to learning without enrolling",
        { tag: ["@e2e", "@enrolment"] },
        async ({ page, adminApi, cleanup, coursePage, lessonPage }) => {
            const firstChapter = "Перший розділ";
            const secondChapter = "Другий розділ";

            const { courseId, firstChapterId } =
                await test.step("Create a published course with a draft and two published chapters", async () => {
                    const courseId =
                        await adminApi.courses.createCourse(createCourseData());
                    cleanup.addCourse(courseId);
                    await adminApi.chapters.createChapter(courseId, {
                        title: "Чернетка розділу",
                        published: false,
                    });
                    const firstChapterId =
                        await adminApi.chapters.createChapter(courseId, {
                            title: firstChapter,
                            published: true,
                        });
                    await adminApi.chapters.createChapter(courseId, {
                        title: secondChapter,
                        published: true,
                    });
                    return { courseId, firstChapterId };
                });

            await test.step("Open the course page", async () => {
                await coursePage.openById(courseId);
                await expect(
                    coursePage.locators.goToLearningLink,
                ).toBeVisible();
                await expect(coursePage.locators.enrolButton).toBeHidden();
                await expect(
                    coursePage.chapterLink(firstChapter),
                ).toBeVisible();
                await expect(
                    coursePage.chapterLink(secondChapter),
                ).toBeVisible();
            });

            await test.step("Click `Перейти до навчання`", async () => {
                await coursePage.goToLearning();
                await expect(page).toHaveURL(
                    `/learn/${courseId}/${firstChapterId}`,
                );
                await expect(
                    lessonPage.chapterHeading(firstChapter),
                ).toBeVisible();
            });
        },
    );
});
