# Example — a page composed of components

Checked in the running app on 2026-12-23. When the real files exist, they win over the code here, and this file keeps
only short templates.

## Base classes

`app/ui/pages/BasePage.ts`

```typescript
import type { Page } from "@playwright/test";
import { Header } from "../components";

export abstract class BasePage {
    /** Path only: Playwright adds `baseURL`. */
    abstract readonly url: string;

    readonly header: Header;

    protected readonly page: Page;

    constructor(page: Page) {
        this.page = page;
        this.header = new Header(page);
    }

    async open(): Promise<void> {
        await this.page.goto(this.url);
    }
}
```

`app/ui/pages/BasePageLocators.ts`

```typescript
import type { Page } from "@playwright/test";

export abstract class BasePageLocators {
    protected readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }
}
```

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
    readonly greeting: Locator = this.page.getByText(/^Вітаємо,/);

    // One card = one CourseCard, built by the page's courseCard(title)
    readonly courseCards: Locator = this.page
        .getByRole("main")
        .getByRole("article");

    // Empty state
    readonly emptyStateMessage: Locator = this.page.getByText(
        "Ви ще не записані на курси.",
    );
    readonly chooseCourseLink: Locator = this.page.getByRole("link", {
        name: "Обрати курс →",
    });
}
```

`app/ui/pages/DashboardPage/DashboardPage.ts`

```typescript
import { CourseCard } from "../../components";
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

`app/ui/pages/DashboardPage/index.ts`

```typescript
export { DashboardPage } from "./DashboardPage";
```

`exact: true` matters: without it, `QA Course` also matches the card of `QA Course 2`.

## Layer barrel

`app/ui/pages/index.ts`

```typescript
export { BasePage } from "./BasePage";
export { BasePageLocators } from "./BasePageLocators";
export { DashboardPage } from "./DashboardPage";
```

Then register the page in `tests/fixtures/pages.ts` (see the `playwright-fixtures` skill).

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
    await expect(page).toHaveURL(/\/sign-in$/);
});
```
