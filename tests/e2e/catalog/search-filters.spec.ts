// plan: specs/catalog.plan.md
import { createCategory, createMarker, messages } from "@data";
import { expect, test } from "@fixtures";
import { catalogUrl } from "./catalog.data";

test.describe("Searching and filtering the catalog", () => {
    test(
        "[E2E-1603] Search finds a course by part of its title or description, in any letter case",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCustomCourse, coursesPage, page }) => {
            const marker = createMarker();

            const [courseA, courseB] =
                await test.step("Create two courses with the marker", () =>
                    Promise.all([
                        createCustomCourse({
                            title: `Курс ${marker} Їжачок`,
                            description: `Ґрунтовний опис ${marker}`,
                        }),
                        createCustomCourse({
                            title: `Курс ${marker} Борсук`,
                            description: `Інший опис ${marker}`,
                        }),
                    ]));

            const cardA = coursesPage.catalogCard(courseA.title);
            const cardB = coursesPage.catalogCard(courseB.title);

            await test.step("Open the catalog", async () => {
                await coursesPage.open();
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toBeVisible();
            });

            await test.step("Type `<m> ЇЖАЧОК` in `Пошук` and click `Знайти`", async () => {
                const query = `${marker.toUpperCase()} ЇЖАЧОК`;
                await coursesPage.fillSearch(query);
                await coursesPage.submitFilters();
                await expect(page).toHaveURL(catalogUrl({ q: [query] }));
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toHaveCount(0);
                await expect(coursesPage.locators.searchInput).toHaveValue(
                    query,
                );
            });

            await test.step("Replace the text with `ҐРУНТОВНИЙ ОПИС <m>` and click `Знайти`", async () => {
                const query = `ҐРУНТОВНИЙ ОПИС ${marker}`;
                await coursesPage.fillSearch(query);
                await coursesPage.submitFilters();
                await expect(page).toHaveURL(catalogUrl({ q: [query] }));
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toHaveCount(0);
            });
        },
    );

    test(
        "[E2E-1604] The category filter shows only the courses of exactly that category",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCustomCourse, coursesPage, page }) => {
            const category = createCategory();

            const [courseA, courseB] =
                await test.step("Create courses in a category and in one whose name starts with it", () =>
                    Promise.all([
                        createCustomCourse({ category }),
                        createCustomCourse({ category: `${category}-2` }),
                    ]));

            const cardA = coursesPage.catalogCard(courseA.title);
            const cardB = coursesPage.catalogCard(courseB.title);

            await test.step("Open the catalog", async () => {
                await coursesPage.open();
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toBeVisible();
            });

            await test.step("Select `<category>` in `Категорія` and click `Знайти`", async () => {
                await coursesPage.selectCategory(category);
                await coursesPage.submitFilters();
                await expect(page).toHaveURL(
                    catalogUrl({ category: [category], q: [""] }),
                );
                await expect(coursesPage.locators.categorySelect).toHaveValue(
                    category,
                );
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toHaveCount(0);
            });

            await test.step("Select `Усі категорії` and click `Знайти`", async () => {
                await coursesPage.selectAllCategories();
                await coursesPage.submitFilters();
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toBeVisible();
            });
        },
    );

    test(
        "[E2E-1605] Search and category together narrow the list",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCustomCourse, coursesPage }) => {
            const marker = createMarker();
            const firstCategory = createCategory();
            const secondCategory = createCategory();

            const [courseA, courseB, courseC] =
                await test.step("Create three courses in two categories", () =>
                    Promise.all([
                        createCustomCourse({
                            title: `Курс A ${marker}`,
                            category: firstCategory,
                        }),
                        createCustomCourse({ category: firstCategory }),
                        createCustomCourse({
                            title: `Курс C ${marker}`,
                            category: secondCategory,
                        }),
                    ]));

            const cardA = coursesPage.catalogCard(courseA.title);
            const cardB = coursesPage.catalogCard(courseB.title);
            const cardC = coursesPage.catalogCard(courseC.title);

            await test.step("Open the catalog, select the first category and click `Знайти`", async () => {
                await coursesPage.open();
                await coursesPage.selectCategory(firstCategory);
                await coursesPage.submitFilters();
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toBeVisible();
                await expect(cardC.locators.root).toHaveCount(0);
            });

            await test.step("Type `<m>` in `Пошук` and click `Знайти`", async () => {
                await coursesPage.fillSearch(marker);
                await coursesPage.submitFilters();
                await expect(coursesPage.locators.categorySelect).toHaveValue(
                    firstCategory,
                );
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toHaveCount(0);
                await expect(cardC.locators.root).toHaveCount(0);
            });

            await test.step("Select `Усі категорії` and click `Знайти`", async () => {
                await coursesPage.selectAllCategories();
                await coursesPage.submitFilters();
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardC.locators.root).toBeVisible();
                await expect(cardB.locators.root).toHaveCount(0);
            });
        },
    );

    test(
        "[E2E-1606] A search without results says that no courses were found",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCourse, coursesPage }) => {
            const course = await test.step("Create a course", () =>
                createCourse());

            await test.step("Open the catalog", async () => {
                await coursesPage.open();
                await expect(
                    coursesPage.catalogCard(course.title).locators.root,
                ).toBeVisible();
                await expect(coursesPage.locators.emptyMessage).toHaveCount(0);
            });

            await test.step("Type `missing-<m>` in `Пошук` and click `Знайти`", async () => {
                const query = `missing-${createMarker()}`;
                await coursesPage.fillSearch(query);
                await coursesPage.submitFilters();
                await expect(coursesPage.locators.emptyMessage).toHaveText(
                    messages.noCoursesFound,
                );
                await expect(coursesPage.locators.courseCards).toHaveCount(0);
                await expect(coursesPage.locators.searchInput).toHaveValue(
                    query,
                );
            });
        },
    );
});
