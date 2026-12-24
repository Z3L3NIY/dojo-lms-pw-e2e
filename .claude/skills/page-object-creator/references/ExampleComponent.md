# Example — components

Checked in the running app on 2026-12-23. When the real files exist, they win over the code here, and this file keeps
only short templates.

## Base classes

`app/ui/components/BaseComponent.ts`

```typescript
import type { Locator, Page } from "@playwright/test";

export abstract class BaseComponent {
    protected readonly root: Locator;

    constructor(root: Locator) {
        this.root = root;
    }

    protected get page(): Page {
        return this.root.page();
    }
}
```

`app/ui/components/BaseComponentLocators.ts`

```typescript
import type { Locator } from "@playwright/test";

export abstract class BaseComponentLocators {
    readonly root: Locator;

    constructor(root: Locator) {
        this.root = root;
    }
}
```

`root` is public on the locators, so a spec can check the block itself (`courseCard.locators.root`). It is protected on
the component, where actions use it.

## Single component: `Header`

On every page exactly once, so it picks its own root. `BasePage` owns it.

`app/ui/components/Header/HeaderLocators.ts`

```typescript
import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class HeaderLocators extends BaseComponentLocators {
    readonly brandLink: Locator = this.root.getByRole("link", { name: "dojo" });
    readonly coursesLink: Locator = this.root.getByRole("link", {
        name: "Курси",
    });

    // Guest only
    readonly signInLink: Locator = this.root.getByRole("link", {
        name: "Увійти",
    });
    readonly signUpLink: Locator = this.root.getByRole("link", {
        name: "Зареєструватися",
    });

    // Signed-in users only
    readonly dashboardLink: Locator = this.root.getByRole("link", {
        name: "Моє навчання",
    });
    // CSS: the name is a plain <span> whose text differs for every user
    readonly username: Locator = this.root.locator(".username");
    readonly signOutButton: Locator = this.root.getByRole("button", {
        name: "Вийти",
    });

    // Admin only
    readonly manageCoursesLink: Locator = this.root.getByRole("link", {
        name: "Керування курсами",
    });
}
```

`app/ui/components/Header/Header.ts`

```typescript
import type { Page } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { HeaderLocators } from "./HeaderLocators";

export class Header extends BaseComponent {
    readonly locators: HeaderLocators = new HeaderLocators(this.root);

    constructor(page: Page) {
        super(page.getByRole("banner"));
    }

    async signOut(): Promise<void> {
        await this.locators.signOutButton.click();
    }
}
```

`app/ui/components/Header/index.ts`

```typescript
export { Header } from "./Header";
```

## Repeated component: `CourseCard`

One instance is one course on the dashboard. The page finds the card and passes its root (see `ExamplePage.md`), so the
class needs no constructor, and its locators don't need the course title.

`app/ui/components/CourseCard/CourseCardLocators.ts`

```typescript
import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CourseCardLocators extends BaseComponentLocators {
    readonly title: Locator = this.root.getByRole("heading", { level: 2 });
    readonly statusBadge: Locator = this.root.getByText(
        /^(У процесі|Завершено)$/,
    );
    readonly completedChapters: Locator =
        this.root.getByText(/^Завершено розділів:/);
    readonly progressBar: Locator = this.root.getByRole("progressbar");
    readonly percent: Locator = this.root.getByText(/^\d+%$/);
    readonly continueLink: Locator = this.root.getByRole("link", {
        name: "Продовжити →",
    });
}
```

`app/ui/components/CourseCard/CourseCard.ts`

```typescript
import { BaseComponent } from "../BaseComponent";
import { CourseCardLocators } from "./CourseCardLocators";

/** One course on the dashboard. The catalog's card is a different block: `CatalogCourseCard`. */
export class CourseCard extends BaseComponent {
    readonly locators: CourseCardLocators = new CourseCardLocators(this.root);

    async continueLearning(): Promise<void> {
        await this.locators.continueLink.click();
    }
}
```

`app/ui/components/CourseCard/index.ts`

```typescript
export { CourseCard } from "./CourseCard";
```

## Layer barrel

`app/ui/components/index.ts`

```typescript
export { BaseComponent } from "./BaseComponent";
export { BaseComponentLocators } from "./BaseComponentLocators";
export { CourseCard } from "./CourseCard";
export { Header } from "./Header";
```
