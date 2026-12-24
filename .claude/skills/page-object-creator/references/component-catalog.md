# Component catalog — Dojo LMS Lite

The app's reusable blocks. Check this list before creating a class, and use its name and root.

All roots were checked in the running app on **2026-12-23**: each matched exactly one element.
If the app has changed since then (the check is at the top of the `dojo-lms-business-context` skill), check the root again
before use.

**Class** says whether the class exists in `app/ui/components/`. Create it when a test needs it, then update the status.
`main` is `page.getByRole("main")`.

## Every page

| Component | Root                       | Kind   | Contents                                                                                                                                    | Class                                      |
| --------- | -------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `Header`  | `page.getByRole("banner")` | single | links `dojo`, `Курси`; guest: `Увійти`, `Зареєструватися`; signed in: `Моє навчання`, user name, button `Вийти`; admin: `Керування курсами` | exists as `HeaderComponent`, to be renamed |

## Student pages

| Component           | Page and list                                                      | One instance                       | Contents                                                                                                                                                                        | Class                                                        |
| ------------------- | ------------------------------------------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `CourseCard`        | `/dashboard`: `main.getByRole("article")`                          | has `heading` level 2, exact title | status badge, title (not a link), `Завершено розділів: x / y`, progress bar, percent, link `Продовжити →`                                                                       | not yet (`course…(title)` methods in the dashboard locators) |
| `CatalogCourseCard` | `/courses`: `main.getByRole("article")`                            | has `heading` level 2, exact title | category badge (`Навчання` if empty), title link, description (first 160 characters), `Розділів: N`, link `Відкрити →`                                                          | not yet                                                      |
| `ExerciseCard`      | lesson, tab `Вправи`: `getByRole("tabpanel").getByRole("article")` | has `heading` level 3, exact title | `✓ Виконано` once passed, prompt, result (`status`), error (`alert`). Quiz: `radio`s, button `Перевірити відповідь`. JavaScript: textbox `JavaScript`, button `Запустити тести` | not yet                                                      |

The lesson itself is an `article` too, so `main.getByRole("article")` finds one more than the number of exercises.

## Admin pages

Lists are `main.getByRole("listitem")`; `details` blocks are `main.getByRole("group")`.

| Component         | Page                                                                        | One instance                                                                   | Contents                                                                                                                 | Class   |
| ----------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ------- |
| `AdminCourseItem` | `/admin/courses`                                                            | list item, has `link`, exact title                                             | link, badge `Опубліковано` or `Чернетка`                                                                                 | not yet |
| `CourseForm`      | `/admin/courses` (new), course page (edit)                                  | `main.locator("form")`, has `textbox` `Назва курсу`                            | title, description, category, checkbox `Опубліковано`, submit `Створити курс` or `Зберегти курс`                         | not yet |
| `SortableItem`    | course page (chapters), chapter page (exercises)                            | list item, has `getByText(/^\d+\. <title>$/)`                                  | number, title (a link for chapters only), buttons `↑ <title>` (not in the first), `↓ <title>` (not in the last)          | not yet |
| `ChapterForm`     | course page (new, inside the collapsed `Новий розділ`), chapter page (edit) | `main.locator("form")`, has `getByLabel("Назва розділу")`                      | title, `Опубліковано`; edit only: notes, video link, homework. Submit `Створити розділ` or `Зберегти розділ`             | not yet |
| `AttachmentItem`  | course page                                                                 | list item, has `link`, exact file name                                         | download link, button `Видалити файл` (native confirm)                                                                   | not yet |
| `ParticipantItem` | course page                                                                 | list item, has `getByText(email, { exact: true })`                             | name, e-mail, button `Відкликати доступ` (native confirm)                                                                | not yet |
| `HomeworkReview`  | course page                                                                 | group, contains the student's e-mail, and has `getByText` with `· <chapter> ·` | summary `<name> · <chapter> · <status>`, e-mail, answer, `Рішення`, `Коментар`, button `Зберегти перевірку`              | not yet |
| `ExerciseEditor`  | chapter page                                                                | group, text starts with `<title> · ` (new exercise: `Нова вправа`)             | summary, exercise fields, submit `Зберегти вправу` or `Додати вправу`; existing only: `Видалити вправу` (native confirm) | not yet |

- `ChapterForm` uses `getByLabel` because `getByRole` doesn't find fields inside the collapsed `Новий розділ`.
- `HomeworkReview`: the e-mail alone isn't enough, one student can submit homework for several chapters.

## Not extracted

- **Footer** (`contentinfo`): static text on every page, without links or actions.
- **Lesson navigation** (`complementary`), **lesson tabs**, **upload form**, **danger zones**: they are on one page, or
  hold a single button. Their locators belong to the page.
