// plan: specs/catalog.plan.md
import { createCategory, createMarker, messages } from "@data";
import { expect, test } from "@fixtures";
import { catalogUrl } from "./catalog.data";

test.describe("Filter fields follow the URL", () => {
    test(
        "[E2E-1607] Back and Forward show the URL's filters in the fields",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCustomCourse, coursesPage, page }) => {
            const [courseA, courseB] =
                await test.step("Create two courses with their own categories", () =>
                    Promise.all([
                        createCustomCourse({ category: createCategory() }),
                        createCustomCourse({ category: createCategory() }),
                    ]));

            const cardA = coursesPage.catalogCard(courseA.title);
            const cardB = coursesPage.catalogCard(courseB.title);
            const { searchInput, categorySelect } = coursesPage.locators;

            await test.step("Open the catalog", async () => {
                await coursesPage.open();
                await expect(searchInput).toHaveValue("");
                await expect(categorySelect).toHaveValue("");
            });

            await test.step("Type A's title, select A's category and click `Знайти`", async () => {
                await coursesPage.fillSearch(courseA.title);
                await coursesPage.selectCategory(courseA.data.category);
                await coursesPage.submitFilters();
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toHaveCount(0);
            });

            await test.step("Type B's title, select B's category and click `Знайти`", async () => {
                await coursesPage.fillSearch(courseB.title);
                await coursesPage.selectCategory(courseB.data.category);
                await coursesPage.submitFilters();
                await expect(cardB.locators.root).toBeVisible();
                await expect(cardA.locators.root).toHaveCount(0);
            });

            await test.step("Type `not submitted` in `Пошук`, select A's category, and go back in the browser", async () => {
                await coursesPage.fillSearch("not submitted");
                await coursesPage.selectCategory(courseA.data.category);
                await coursesPage.goBack();
                await expect(searchInput).toHaveValue(courseA.title);
                await expect(categorySelect).toHaveValue(courseA.data.category);
                await expect(cardA.locators.root).toBeVisible();
            });

            await test.step("Type `not submitted` in `Пошук` and go back again", async () => {
                await coursesPage.fillSearch("not submitted");
                await coursesPage.goBack();
                await expect(page).toHaveURL("/courses");
                await expect(searchInput).toHaveValue("");
                await expect(categorySelect).toHaveValue("");
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toBeVisible();
            });

            await test.step("Go forward in the browser", async () => {
                await coursesPage.goForward();
                await expect(searchInput).toHaveValue(courseA.title);
                await expect(categorySelect).toHaveValue(courseA.data.category);
            });

            await test.step("Go forward again", async () => {
                await coursesPage.goForward();
                await expect(searchInput).toHaveValue(courseB.title);
                await expect(categorySelect).toHaveValue(courseB.data.category);
                await expect(cardB.locators.root).toBeVisible();
                await expect(cardA.locators.root).toHaveCount(0);
            });
        },
    );

    test(
        "[E2E-1608] `Скинути` clears the applied search and category, and Back restores them",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCustomCourse, coursesPage, page }) => {
            const [courseA, courseB] =
                await test.step("Create two courses with their own categories", () =>
                    Promise.all([
                        createCustomCourse({ category: createCategory() }),
                        createCustomCourse({ category: createCategory() }),
                    ]));

            const cardA = coursesPage.catalogCard(courseA.title);
            const cardB = coursesPage.catalogCard(courseB.title);
            const { searchInput, categorySelect } = coursesPage.locators;

            await test.step("Open `/courses?q=<A's title>&category=<A's category>`", async () => {
                await coursesPage.openWithFilters({
                    q: courseA.title,
                    category: courseA.data.category,
                });
                await expect(searchInput).toHaveValue(courseA.title);
                await expect(categorySelect).toHaveValue(courseA.data.category);
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toHaveCount(0);
            });

            await test.step("Click `Скинути`", async () => {
                await coursesPage.resetFilters();
                await expect(page).toHaveURL("/courses");
                await expect(searchInput).toHaveValue("");
                await expect(categorySelect).toHaveValue("");
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toBeVisible();
            });

            await test.step("Go back in the browser", async () => {
                await coursesPage.goBack();
                await expect(searchInput).toHaveValue(courseA.title);
                await expect(categorySelect).toHaveValue(courseA.data.category);
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toHaveCount(0);
            });
        },
    );

    test(
        "[E2E-1609] With repeated parameters the fields and the list use the first value",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCustomCourse, coursesPage, page }) => {
            const firstText = createMarker();
            const secondText = createMarker();

            const [courseA, courseB] =
                await test.step("Create two courses with their own categories and descriptions", () =>
                    Promise.all([
                        createCustomCourse({
                            category: createCategory(),
                            description: firstText,
                        }),
                        createCustomCourse({
                            category: createCategory(),
                            description: secondText,
                        }),
                    ]));

            const cardA = coursesPage.catalogCard(courseA.title);
            const cardB = coursesPage.catalogCard(courseB.title);

            await test.step("Open `/courses?q=<m1>&q=<m2>&category=<A's category>&category=<B's category>`", async () => {
                await coursesPage.openWithFilters({
                    q: [firstText, secondText],
                    category: [courseA.data.category, courseB.data.category],
                });
                await expect(coursesPage.locators.heading).toBeVisible();
                await expect(coursesPage.locators.searchInput).toHaveValue(
                    firstText,
                );
                await expect(coursesPage.locators.categorySelect).toHaveValue(
                    courseA.data.category,
                );
                await expect(cardA.locators.root).toBeVisible();
                await expect(cardB.locators.root).toHaveCount(0);
            });

            await test.step("Click `Знайти`", async () => {
                await coursesPage.submitFilters();
                await expect(page).toHaveURL(
                    catalogUrl({
                        q: [firstText],
                        category: [courseA.data.category],
                    }),
                );
            });
        },
    );

    test(
        "[E2E-1610] `Скинути` also clears values that weren't submitted",
        { tag: ["@e2e", "@catalog"] },
        async ({ createCustomCourse, coursesPage, page }) => {
            const [courseA] =
                await test.step("Create two courses with their own categories", () =>
                    Promise.all([
                        createCustomCourse({ category: createCategory() }),
                        createCustomCourse({ category: createCategory() }),
                    ]));

            const { searchInput, categorySelect } = coursesPage.locators;

            await test.step("Open the catalog", async () => {
                await coursesPage.open();
                await expect(searchInput).toHaveValue("");
                await expect(categorySelect).toHaveValue("");
            });

            await test.step("Type `not submitted` in `Пошук` and select A's category", async () => {
                await coursesPage.fillSearch("not submitted");
                await coursesPage.selectCategory(courseA.data.category);
                await expect(searchInput).toHaveValue("not submitted");
                await expect(categorySelect).toHaveValue(courseA.data.category);
                await expect(page).toHaveURL("/courses");
            });

            await test.step("Click `Скинути`", async () => {
                await coursesPage.resetFilters();
                await expect(searchInput).toHaveValue("");
                await expect(categorySelect).toHaveValue("");
                await expect(page).toHaveURL("/courses");
            });
        },
    );

    // Bug B11: a category that no published course has isn't offered, so `Усі категорії` is shown instead
    test.fail(
        "[E2E-1611] A category that is no longer offered stays selected",
        { tag: ["@e2e", "@catalog"] },
        async ({
            createCustomCourse,
            setCoursePublished,
            coursesPage,
            page,
        }) => {
            const [courseA, courseB] =
                await test.step("Create two courses with their own categories", () =>
                    Promise.all([
                        createCustomCourse({ category: createCategory() }),
                        createCustomCourse({ category: createCategory() }),
                    ]));

            const cardA = coursesPage.catalogCard(courseA.title);
            const cardB = coursesPage.catalogCard(courseB.title);
            const { categorySelect, emptyMessage } = coursesPage.locators;

            await test.step("Open the catalog, select A's category and click `Знайти`", async () => {
                await coursesPage.open();
                await coursesPage.selectCategory(courseA.data.category);
                await coursesPage.submitFilters();
                await expect(cardA.locators.root).toBeVisible();
            });

            await test.step("Select B's category and click `Знайти`", async () => {
                await coursesPage.selectCategory(courseB.data.category);
                await coursesPage.submitFilters();
                await expect(cardB.locators.root).toBeVisible();
                await expect(cardA.locators.root).toHaveCount(0);
            });

            await test.step("The admin unpublishes course A through the API. Go back in the browser", async () => {
                await setCoursePublished(courseA, false);
                await coursesPage.goBack();
                await expect(page).toHaveURL(
                    catalogUrl({ category: [courseA.data.category] }),
                );
                await expect(emptyMessage).toHaveText(messages.noCoursesFound);
                await expect(categorySelect).toHaveValue(courseA.data.category);
            });

            await test.step("Click `Знайти`", async () => {
                await coursesPage.submitFilters();
                await expect(page).toHaveURL(
                    catalogUrl({ category: [courseA.data.category] }),
                );
                await expect(categorySelect).toHaveValue(courseA.data.category);
                await expect(emptyMessage).toHaveText(messages.noCoursesFound);
            });
        },
    );
});
