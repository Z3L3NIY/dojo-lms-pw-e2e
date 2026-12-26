// plan: specs/enrolment.plan.md
import { createCourseData, messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Enrolling from the course page", () => {
    test(
        "[E2E-0603] Student enrols in a published course and gets access to its lessons",
        { tag: ["@e2e", "@enrolment"] },
        async ({
            page,
            adminApi,
            cleanup,
            coursePage,
            lessonPage,
            dashboardPage,
            signedInStudent: _,
        }) => {
            const course = createCourseData();
            const firstChapter = "Перший розділ";
            const secondChapter = "Другий розділ";
            const notes = "Notes of the first chapter";

            const { courseId, firstChapterId } =
                await test.step("Create a published course with two chapters", async () => {
                    const courseId =
                        await adminApi.courses.createCourse(course);
                    cleanup.addCourse(courseId);
                    const firstChapterId =
                        await adminApi.chapters.createChapter(courseId, {
                            title: firstChapter,
                            notes,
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
                await expect(coursePage.locators.enrolButton).toBeVisible();
                await expect(coursePage.locators.goToLearningLink).toBeHidden();
                await expect(
                    coursePage.chapterItem(firstChapter),
                ).toBeVisible();
                await expect(
                    coursePage.chapterItem(secondChapter),
                ).toBeVisible();
                await expect(coursePage.chapterLink(firstChapter)).toBeHidden();
                await expect(
                    coursePage.chapterLink(secondChapter),
                ).toBeHidden();
            });

            await test.step("Click `Записатися на курс`", async () => {
                await coursePage.enrol();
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
                await expect(page).toHaveURL(`/courses/${courseId}`);
            });

            await test.step("Reload the page", async () => {
                await coursePage.reload();
                await expect(
                    coursePage.locators.goToLearningLink,
                ).toBeVisible();
                await expect(coursePage.locators.enrolButton).toBeHidden();
            });

            await test.step("Click `Перейти до навчання`", async () => {
                await coursePage.goToLearning();
                await expect(page).toHaveURL(
                    `/learn/${courseId}/${firstChapterId}`,
                );
                await expect(
                    lessonPage.chapterHeading(firstChapter),
                ).toBeVisible();
                await expect(lessonPage.noteText(notes)).toBeVisible();
            });

            await test.step("Open `/dashboard`", async () => {
                const courseCard = dashboardPage.courseCard(course.title);
                await dashboardPage.open();
                await expect(courseCard.locators.statusBadge).toHaveText(
                    "У процесі",
                );
                await expect(courseCard.locators.completedChapters).toHaveText(
                    "Завершено розділів: 0 / 2",
                );
                await expect(courseCard.locators.percent).toHaveText("0%");
            });
        },
    );

    test(
        "[E2E-0604] Enrolling again from an outdated tab isn't an error",
        { tag: ["@e2e", "@enrolment"] },
        async ({
            adminApi,
            cleanup,
            coursePage,
            dashboardPage,
            openNewTab,
            signedInStudent: _,
        }) => {
            const course = createCourseData();

            const courseId =
                await test.step("Create a published course with one chapter", async () => {
                    const id = await adminApi.courses.createCourse(course);
                    cleanup.addCourse(id);
                    await adminApi.chapters.createChapter(id, {
                        title: "Перший розділ",
                        published: true,
                    });
                    return id;
                });

            await test.step("Open the course page", async () => {
                await coursePage.openById(courseId);
                await expect(coursePage.locators.enrolButton).toBeVisible();
            });

            const secondTab =
                await test.step("Open the same course page in a second tab", async () => {
                    const tab = await openNewTab();
                    await tab.coursePage.openById(courseId);
                    await expect(
                        tab.coursePage.locators.enrolButton,
                    ).toBeVisible();
                    return tab;
                });

            await test.step("In the first tab, click `Записатися на курс`", async () => {
                await coursePage.enrol();
                await expect(
                    coursePage.locators.goToLearningLink,
                ).toBeVisible();
            });

            await test.step("In the second tab, which still shows the button, click `Записатися на курс`", async () => {
                const response =
                    await secondTab.coursePage.enrolAndGetResponse(courseId);
                expect(response.status()).toBe(200);
                await expect(
                    secondTab.coursePage.locators.goToLearningLink,
                ).toBeVisible();
                await expect(
                    secondTab.coursePage.locators.enrolButton,
                ).toBeHidden();
                await expect(
                    secondTab.coursePage.locators.errorMessage,
                ).toBeHidden();
            });

            await test.step("Open `/dashboard`", async () => {
                await dashboardPage.open();
                await expect(
                    dashboardPage.courseCard(course.title).locators.root,
                ).toHaveCount(1);
            });
        },
    );

    test(
        "[E2E-0605] Student enrolled in a course without published chapters is told about the enrolment",
        { tag: ["@e2e", "@enrolment"] },
        async ({ adminApi, cleanup, coursePage, signedInStudent: _ }) => {
            const courseId =
                await test.step("Create a published course without chapters", async () => {
                    const id =
                        await adminApi.courses.createCourse(createCourseData());
                    cleanup.addCourse(id);
                    return id;
                });

            await test.step("Open the course page", async () => {
                await coursePage.openById(courseId);
                await expect(coursePage.locators.enrolButton).toBeVisible();
            });

            await test.step("Click `Записатися на курс`", async () => {
                await coursePage.enrol();
                await expect(coursePage.locators.enrolledMessage).toHaveText(
                    messages.enrolledInCourse,
                );
                await expect(coursePage.locators.enrolButton).toBeHidden();
                await expect(coursePage.locators.goToLearningLink).toBeHidden();
            });
        },
    );
});
