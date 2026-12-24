# Example — components

Short templates. The real code is in `app/ui/components/`; if they differ, the real code wins. The base classes
`BaseComponent.ts` and `BaseComponentLocators.ts` are there too.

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
    // Guest only
    readonly signInLink: Locator = this.root.getByRole("link", {
        name: "Увійти",
    });

    // Signed-in users only
    // CSS: the name is a plain <span> whose text differs for every user
    readonly username: Locator = this.root.locator(".username");
    readonly signOutButton: Locator = this.root.getByRole("button", {
        name: "Вийти",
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

## Repeated component: `CourseCard`

One instance is one course on the dashboard. The page finds the card and passes its root (see `ExamplePage.md`), so the
class needs no constructor, and its locators don't need the course title.

`app/ui/components/CourseCard/CourseCardLocators.ts`

```typescript
import type { Locator } from "@playwright/test";
import { BaseComponentLocators } from "../BaseComponentLocators";

// The app has no data-test attributes: locators use roles and Ukrainian accessible names.
export class CourseCardLocators extends BaseComponentLocators {
    readonly statusBadge: Locator = this.root.getByText(
        /^(У процесі|Завершено)$/,
    );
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

## Barrels

The folder's `index.ts` exports the component only, and `app/ui/components/index.ts` exports it from the folder:
`export { CourseCard } from "./CourseCard";` in both.
