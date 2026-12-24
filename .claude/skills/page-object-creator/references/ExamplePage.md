# Example — a page composed of components

Short templates. The real code is in `app/ui/pages/`; if they differ, the real code wins. The base classes `BasePage.ts`
(owns the header, `open()`) and `BasePageLocators.ts` are there too.

## `DashboardPage`

The locators class holds what belongs to this page only, plus the list of cards. What is inside a card belongs to
`CourseCard`.

`app/ui/pages/DashboardPage/DashboardPageLocators.ts`

```typescript
import type { Locator } from "@playwright/test";
import { BasePageLocators } from "../BasePageLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class DashboardPageLocators extends BasePageLocators {
    readonly heading: Locator = this.page.getByRole("heading", {
        name: "Моє навчання",
        level: 1,
    });

    // One card = one CourseCard, built by the page's courseCard(title)
    readonly courseCards: Locator = this.page
        .getByRole("main")
        .getByRole("article");
}
```

`app/ui/pages/DashboardPage/DashboardPage.ts`

```typescript
import { CourseCard } from "@components";
import { BasePage } from "../BasePage";
import { DashboardPageLocators } from "./DashboardPageLocators";

export class DashboardPage extends BasePage {
    readonly url = "/dashboard";

    readonly locators: DashboardPageLocators = new DashboardPageLocators(
        this.page,
    );

    courseCard(title: string): CourseCard {
        return new CourseCard(
            this.locators.courseCards.filter({
                has: this.page.getByRole("heading", {
                    name: title,
                    level: 2,
                    exact: true,
                }),
            }),
        );
    }
}
```

`exact: true` matters: without it, `QA Course` also matches the card of `QA Course 2`.

The folder's `index.ts` and `app/ui/pages/index.ts` both export the page:
`export { DashboardPage } from "./DashboardPage";`. Then register it in `tests/fixtures/pages.ts` (see the
`playwright-fixtures` skill).

## Use in a spec

The page gives the component, the component gives locators and actions, and the spec does the checking:

```typescript
const courseCard = dashboardPage.courseCard(course.title);

await test.step("Open the dashboard", async () => {
    await dashboardPage.open();
    await expect(courseCard.locators.statusBadge).toHaveText("У процесі");
    await expect(courseCard.locators.percent).toHaveText("0%");
});

await test.step("Continue the course", async () => {
    await courseCard.continueLearning();
    await expect(page).toHaveURL(/\/learn\//);
});

await test.step("Sign out", async () => {
    await dashboardPage.header.signOut();
    await expect(page).toHaveURL("/sign-in");
});
```
