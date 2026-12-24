---
name: playwright-locators
description: Rules for choosing, scoping and naming Playwright locators for Dojo LMS Lite (accessible markup, Ukrainian names, no data-test attributes). Use when writing or changing a locator in a `…Locators.ts` class or a page method, when turning `playwright-cli generate-locator` output into code, when choosing between getByRole, getByText, getByLabel and CSS, when a component needs a root, or when a test fails with a strict mode violation or an element that isn't found.
---

# Locators

The app has no `data-test` attributes, but its markup is accessible. Where locators live (page or component, class
layout) is in the `page-object-creator` skill. Verified block roots are in its `references/component-catalog.md`.

Docs: [locators](https://playwright.dev/docs/locators). Check them when unsure.

## Which locator?

Use the first one that fits:

1. `getByRole`, with the exact Ukrainian accessible name (`level` for headings)
2. `getByLabel`, for form fields that `getByRole` can't find
3. `getByText`, for non-interactive content
4. `getByPlaceholder`
5. `getByAltText`
6. `getByTitle`
7. `getByTestId` (unused until the app adds `data-testid`)
8. CSS, with a one-line comment explaining why

## Rules

- **One element.** Scope to a landmark or the component's root instead of using `nth()` or `first()`,
  unless the order is what the test checks.
- **Names match substrings by default.** Add `exact: true` when names overlap, and always for titles:
  `getByRole("heading", { name: title, exact: true })`. Without it, `QA Course` also finds `QA Course 2`.
- **Regular expressions only for text that changes**, anchored: `getByText(/^Завершено розділів:/)`.
- **Copy names, never retype them**: from the source or `playwright-cli --raw generate-locator <ref>`.
- **Generated locators are a starting point**: scope them and apply the order above.
- Each locators class starts with:
  `// The app has no data-test attributes: locators use roles and Ukrainian accessible names.`

## In this app

Background: `dojo-lms-business-context`, `references/known-issues.md` (Q1, Q4).

- **Error messages**: `getByRole("main").getByRole("alert")`. Every page has a second `alert` outside `main`.
- **`Увійти` and `Зареєструватися`** are header links and form buttons: use the role, never `getByText`.
- **Forms have no role**, because they have no accessible name: use `locator("form")` with a comment, filtered by a
  field.
- **Don't find a form by its button**: while a request runs, its label changes to `Зачекайте…` (exercises:
  `Перевіряємо…`), and the root stops matching.
- **`details` blocks have the role `group`** but no name: filter by the summary's text. Open a collapsed one with
  `getByText` on the summary: `getByRole` finds nothing inside until then, `getByLabel` does.

## Check it

Try the locator in the running app, in every state it covers (empty and filled; guest, student and admin). It must match
exactly one element, unless it's a list.
