---
name: page-object-creator
description: Create or extend Page Objects and Components for the Dojo LMS Lite Playwright project in this repo, using a component-based structure (app/ui/pages, app/ui/components) and composition. Use when the user asks for a new page class, page actions or locators, or for a reusable UI block (header, course card, exercise card, participant row, homework review, exercise editor, course or chapter form), when an action opens a native confirm or a dialog, or when a page object holds or duplicates locators that belong to a shared block.
---

# Page Object creator (component-based)

**Pages are composed of components**, and each block is described exactly once. The layers, naming, locator order and
the "checks live in specs" rule are in `AGENTS.md`; this skill shows how to apply them.

Read these before writing code, and match their style:

| File                              | Shows                                                                                     |
| --------------------------------- | ----------------------------------------------------------------------------------------- |
| `references/component-catalog.md` | The app's reusable blocks with **verified roots**, and which classes exist                |
| `references/ExampleComponent.md`  | Base classes, a single component (`Header`) and a repeated one (`CourseCard`)             |
| `references/ExamplePage.md`       | `BasePage` with the header, `DashboardPage` that returns `CourseCard`s, and use in a spec |

The examples are the target design. Until the "Current state" checklist in `AGENTS.md` is done, code in `app/` may still
use old names (`HeaderComponent`, `…PageLocator`, `.js` imports): don't copy them. If the base classes you need aren't
migrated yet, say so before you build on them.

## Folder structure

```text
app/ui/
  components/
    BaseComponent.ts
    BaseComponentLocators.ts
    index.ts                    # both base classes + every component
    Header/
      Header.ts
      HeaderLocators.ts
      index.ts                  # exports Header only
    CourseCard/ ...
  pages/
    BasePage.ts                 # owns the header
    BasePageLocators.ts
    index.ts
    DashboardPage/
      DashboardPage.ts
      DashboardPageLocators.ts
      index.ts
```

Add `<Name>.types.ts` only when there are types, and export them with `export type`.

## Component or page locator?

Extract a component when the block appears on 2+ pages or repeats within one page. Otherwise its locators stay in the
page's own locators class. Look in `component-catalog.md` first: use its name and root, and create the class only when
the current task needs it.

Similar-looking blocks with different content are different components: the dashboard's `CourseCard` and the catalog's
`CatalogCourseCard` share only a title and a badge. Every locator in a class must exist on its block in some state of the
app; otherwise `toBeHidden()` passes for the wrong reason.

If a page you're changing still holds a shared block's locators, move them into the component. Report duplicates in
other pages; don't refactor them.

## Composition

- **Single** block: the constructor takes `Page` and picks its own root (`super(page.getByRole("banner"))`). The owner
  exposes it as a `readonly` field.
- **Repeated** block: no constructor of its own, it inherits `root`. A page method finds one instance by what the user
  sees: `dashboardPage.courseCard(title)`. Don't select by index unless the order is what the test checks.
- Return the component even if it may not exist yet: locators are lazy, so
  `await expect(dashboardPage.courseCard(title).locators.root).toBeHidden()` works.
- Components can contain other components, but never import a page.
- No pass-through methods: tests call `page.component.action()` directly. Add a page method only when it combines steps.
- Only pages are registered as fixtures.

## Classes

- `readonly locators` is public and set in a field initializer. That works in subclasses, because `page` and `root` are
  already set by `super()`. In the base classes themselves, assign in the constructor: there, initializers run first.
- `url` is path-only. If the route needs an ID, `url` is the fixed prefix and a method takes the ID. The inherited
  `open()` then opens the prefix, so tests don't use it:

    ```typescript
    readonly url = "/courses";

    async openById(courseId: string): Promise<void> {
        await this.page.goto(`${this.url}/${courseId}`);
    }
    ```

- Actions are named after what the user does (`signIn`, `continueLearning`, `revokeAccess`) and return `Promise<void>`,
  or the ID of what they created (see the `playwright-network` skill).
- A form that creates a user or course gets two methods: `signUp` must succeed and returns the ID; `attemptSignUp` only
  fills and submits, for input that the app rejects. `signUp` calls `attemptSignUp`.
- No `expect*` methods and no getters that return text or booleans: specs check `locators` with web-first assertions.
- No test data in page objects: tests pass it in.

## Locators in this app

- **Match titles exactly**: `getByRole("heading", { name: title, exact: true })`. Without `exact`, `QA Course` also
  finds `QA Course 2`.
- **Scope to `main`** for error messages (`getByRole("main").getByRole("alert")`) and for the form buttons `Увійти` and
  `Зареєструватися`, whose text is also in the header.
- **Don't find a form by its button**: while a request runs, its label changes to `Зачекайте…` (exercises:
  `Перевіряємо…`), and the root stops matching. Use a field.
- **Forms have no role**, because they have no accessible name: use `locator("form")` with a comment, filtered by a
  field.
- **`details` blocks have the role `group`** but no name: filter by the summary's text. `getByRole` doesn't find
  anything inside a collapsed one, so open it first (`getByText` on the summary).
- **Values that tests pass in** (titles, e-mails) go into page methods, never into locator fields.

## Dialogs

The app has no HTML dialogs. Deleting and revoking access open the browser's native `window.confirm`. Accept it inside
the action, and register the handler **before** the click; without a handler Playwright dismisses the dialog and nothing
is deleted:

```typescript
/** Accepts the browser's native confirm. */
async revokeAccess(): Promise<void> {
    this.page.once("dialog", (dialog) => dialog.accept());
    await this.locators.revokeAccessButton.click();
}
```

Tests that cancel the confirm or check its text: see the `playwright-network` skill.

When the app gets its first real dialog, create `app/ui/modals/` (`@modals`): `BaseModal` extends `BaseComponent`, each
modal is a folder `<Name>Modal/` with its root found by `getByRole("dialog", { name })`, and its page exposes it as a
`readonly` field. Modals may import components, never pages.

## Workflow

1. Read the area in `dojo-lms-business-context`, and `component-catalog.md`.
2. Start the app as `AGENTS.md` says, and inspect the page with `playwright-cli` (named session, closed at the end).
   Check it in every state the locators cover: empty and filled, guest, student and admin.
3. Create missing components first: locators → class → folder `index.ts` → `components/index.ts`. Update the class's
   status in `component-catalog.md`. A new block gets its own row, with the root checked live and the date.
4. Create or update the page: locators → class → `index.ts` → `pages/index.ts`.
5. Register every **new page** in `tests/fixtures/pages.ts` (`playwright-fixtures` skill).
6. Stop the app, then run `npm run check` and the specs that use the changed classes. If no spec uses them, say so.
7. Don't edit unrelated pages, tests or config. In your reply, list the components you created or reused and the
   duplicates you left alone.
