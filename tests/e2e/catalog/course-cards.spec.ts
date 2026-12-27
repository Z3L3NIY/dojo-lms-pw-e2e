// plan: specs/catalog.plan.md
import { createCategory, createMarker } from "@data";
import { expect, test } from "@fixtures";

test.describe("Course cards in the catalog", () => {
    test(
        "[E2E-1601] A guest sees a published course's card and opens the course from it",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCustomCourse, coursesPage, coursePage, page }) => {
            const course =
                await test.step("Create a published course with a category, a description and two chapters", () =>
                    createCustomCourse(
                        {
                            category: createCategory(),
                            description: `Опис курсу ${createMarker()}`,
                        },
                        { title: "Перший" },
                        { title: "Другий" },
                    ));

            const card = coursesPage.catalogCard(course.title);

            await test.step("Open the catalog", async () => {
                await coursesPage.open();
                await expect(coursesPage.locators.heading).toBeVisible();
                await expect(card.locators.category).toHaveText(
                    course.data.category,
                );
                await expect(card.locators.title).toHaveText(course.title);
                await expect(card.locators.description).toHaveText(
                    course.data.description,
                );
                await expect(card.locators.chapterCount).toHaveText(
                    "Розділів: 2",
                );
                await expect(card.locators.titleLink).toHaveAttribute(
                    "href",
                    `/courses/${course.courseId}`,
                );
            });

            await test.step("Click the link `Відкрити →` on the card", async () => {
                await card.openCourse();
                await expect(page).toHaveURL(`/courses/${course.courseId}`);
                await expect(coursePage.locators.courseTitle).toHaveText(
                    course.title,
                );
            });
        },
    );

    // Bug B12: the card shows the description as entered, with its Markdown marks
    test.fail(
        "[E2E-1612] The card shows the description without Markdown marks",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCustomCourse, coursesPage }) => {
            const course =
                await test.step("Create a course with a Markdown description", () =>
                    createCustomCourse({
                        description:
                            "## Про курс\n\nВивчаємо **Playwright** з нуля. Дивіться [програму курсу](https://example.test/program) перед стартом.",
                    }));

            await test.step("Open the catalog", async () => {
                await coursesPage.open();
                await expect(
                    coursesPage.catalogCard(course.title).locators.description,
                ).toHaveText(
                    "Про курс Вивчаємо Playwright з нуля. Дивіться програму курсу перед стартом.",
                );
            });
        },
    );

    // Bug B13: the card of a course without a category shows `Навчання`
    test.fail(
        "[E2E-1613] The card of a course without a category shows `курс`",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCustomCourse, coursesPage }) => {
            const course =
                await test.step("Create a course with an empty category", () =>
                    createCustomCourse({ category: "" }));

            await test.step("Open the catalog", async () => {
                await coursesPage.open();
                await expect(
                    coursesPage.catalogCard(course.title).locators.category,
                ).toHaveText("курс");
            });
        },
    );

    test(
        "[E2E-1614] The card shows the first 160 characters of a long description",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCustomCourse, coursesPage }) => {
            // Characters 160 and 161 are inside the last but one word
            const description = `${"Довгий опис курсу. ".repeat(8)}Практикуємося щодня.`;

            const course =
                await test.step("Create a course with a long plain description", () =>
                    createCustomCourse({ description }));

            await test.step("Open the catalog", async () => {
                await coursesPage.open();
                await expect(
                    coursesPage.catalogCard(course.title).locators.description,
                ).toHaveText(description.slice(0, 160));
            });
        },
    );
});
