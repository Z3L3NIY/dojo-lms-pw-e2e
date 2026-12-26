// plan: specs/enrolment.plan.md
import { createCourseData } from "@data";
import { expect, test } from "@fixtures";

test.describe("Course page for a guest", () => {
    test(
        "[E2E-0601] Guest reads the description and the numbered programme of a published course",
        { tag: ["@e2e", "@enrolment"] },
        async ({ adminApi, cleanup, coursePage }) => {
            const course = createCourseData({
                description:
                    "## Що ви вивчите\n\n- перший пункт\n\n**Важливо:** тест.\n\n[Документація](https://playwright.dev)",
            });
            const draftChapter = "Чернетка розділу";
            const firstChapter = "Перший розділ";
            const secondChapter = "Другий розділ";

            const courseId =
                await test.step("Create a published course with a draft and two published chapters", async () => {
                    const id = await adminApi.courses.createCourse(course);
                    cleanup.addCourse(id);
                    await adminApi.chapters.createChapter(id, {
                        title: draftChapter,
                        published: false,
                    });
                    await adminApi.chapters.createChapter(id, {
                        title: firstChapter,
                        published: true,
                    });
                    await adminApi.chapters.createChapter(id, {
                        title: secondChapter,
                        published: true,
                    });
                    return id;
                });

            await test.step("Open the course page", async () => {
                await coursePage.openById(courseId);
                await expect(coursePage.locators.courseTitle).toHaveText(
                    course.title,
                );
                await expect(coursePage.locators.descriptionHeading).toHaveText(
                    "Що ви вивчите",
                );
                await expect(
                    coursePage.locators.descriptionListItems,
                ).toHaveText(["перший пункт"]);
                await expect(
                    coursePage.locators.descriptionBoldText,
                ).toHaveText("Важливо:");
                await expect(coursePage.locators.descriptionLink).toHaveText(
                    "Документація",
                );
                await expect(
                    coursePage.locators.descriptionLink,
                ).toHaveAttribute("href", "https://playwright.dev");
                await expect(coursePage.locators.programmeItems).toHaveText([
                    `01 / ${firstChapter}`,
                    `02 / ${secondChapter}`,
                ]);
                await expect(coursePage.chapterLink(firstChapter)).toBeHidden();
                await expect(
                    coursePage.chapterLink(secondChapter),
                ).toBeHidden();
                await expect(coursePage.pageText(draftChapter)).toHaveCount(0);
            });
        },
    );

    test(
        "[E2E-0602] Guest is offered to sign in to start learning",
        { tag: ["@e2e", "@enrolment"] },
        async ({ page, adminApi, cleanup, coursePage, signInPage }) => {
            const courseId =
                await test.step("Create a published course with one chapter", async () => {
                    const id =
                        await adminApi.courses.createCourse(createCourseData());
                    cleanup.addCourse(id);
                    await adminApi.chapters.createChapter(id, {
                        title: "Перший розділ",
                        published: true,
                    });
                    return id;
                });

            await test.step("Open the course page", async () => {
                await coursePage.openById(courseId);
                await expect(
                    coursePage.locators.signInToLearnLink,
                ).toBeVisible();
                await expect(coursePage.locators.enrolButton).toBeHidden();
                await expect(coursePage.locators.goToLearningLink).toBeHidden();
            });

            await test.step("Click `Увійти для навчання`", async () => {
                await coursePage.goToSignIn();
                await expect(page).toHaveURL("/sign-in");
                await expect(signInPage.locators.heading).toBeVisible();
            });
        },
    );
});
