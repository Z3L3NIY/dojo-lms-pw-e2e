// plan: specs/drafts.plan.md
import { seededUsers } from "@data";
import { expect, test } from "@fixtures";

const chapterTitle = "Новий чорновик або урок";

test.describe("A new chapter is a draft unless published", () => {
    test.use({ signedInAs: seededUsers.admin });

    const newChapterCases = [
        {
            testId: "E2E-1108",
            title: "A chapter created without the tick is a draft",
            published: false,
            programme: [],
        },
        {
            testId: "E2E-1109",
            title: "A chapter created with the tick is published",
            published: true,
            programme: [`01 / ${chapterTitle}`],
        },
    ];

    for (const row of newChapterCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@drafts"] },
            async ({
                createCourse,
                adminCoursePage,
                adminChapterPage,
                coursePage,
            }) => {
                const { courseId } =
                    await test.step("Create a published course without chapters", () =>
                        createCourse());

                await test.step("Open the admin course page and `Новий розділ`", async () => {
                    await adminCoursePage.openById(courseId);
                    await adminCoursePage.openNewChapter();
                    await expect(
                        adminCoursePage.newChapterForm.locators
                            .publishedCheckbox,
                    ).not.toBeChecked();
                });

                await test.step("Type `Новий чорновик або урок` in `Назва розділу`, set the checkbox as the table says, and click `Створити розділ`", async () => {
                    await adminCoursePage.createChapter(
                        courseId,
                        chapterTitle,
                        row.published,
                    );
                    await expect(adminChapterPage.locators.heading).toHaveText(
                        chapterTitle,
                    );
                    await expect(
                        adminChapterPage.chapterForm.locators.publishedCheckbox,
                    ).toBeChecked({ checked: row.published });
                });

                await test.step("Open the public course page `/courses/<courseId>`", async () => {
                    await coursePage.openById(courseId);
                    await expect(
                        coursePage.locators.programmeHeading,
                    ).toBeVisible();
                    await expect(coursePage.locators.programmeItems).toHaveText(
                        row.programme,
                    );
                });
            },
        );
    }
});
