# Component catalog — Dojo LMS Lite

The app's reusable blocks. Check this list before creating a class, and use its name and root.

All roots were checked in the running app on **2026-12-23**: each matched exactly one element.
If the app has changed since then (the check is at the top of the `dojo-lms-business-context` skill), check the root again
before use.

Create a class when a test needs it; `app/ui/components/` shows which ones exist.
`main` is `page.getByRole("main")`.

## Every page

| Component | Root                       | Kind   | Contents                                                                                                                                    |
| --------- | -------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `Header`  | `page.getByRole("banner")` | single | links `dojo`, `Курси`; guest: `Увійти`, `Зареєструватися`; signed in: `Моє навчання`, user name, button `Вийти`; admin: `Керування курсами` |

## Student pages

| Component           | Page and list                                                      | One instance                       | Contents                                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CourseCard`        | `/dashboard`: `main.getByRole("article")`                          | has `heading` level 2, exact title | status badge, title (not a link), `Завершено розділів: x / y`, progress bar, percent, link `Продовжити →`                                                                       |
| `CatalogCourseCard` | `/courses`: `main.getByRole("article")`                            | has `heading` level 2, exact title | category badge (`курс` if empty, but see bug B13), title link, description (first 160 characters), `Розділів: N`, link `Відкрити →`                                             |
| `ExerciseCard`      | lesson, tab `Вправи`: `getByRole("tabpanel").getByRole("article")` | has `heading` level 3, exact title | `✓ Виконано` once passed, prompt, result (`status`), error (`alert`). Quiz: `radio`s, button `Перевірити відповідь`. JavaScript: textbox `JavaScript`, button `Запустити тести` |

The lesson itself is an `article` too, so `main.getByRole("article")` finds one more than the number of exercises.

## Admin pages

Lists are `main.getByRole("listitem")`; `details` blocks are `main.getByRole("group")`.

| Component         | Page                                                                        | One instance                                                                   | Contents                                                                                                                 |
| ----------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `AdminCourseItem` | `/admin/courses`                                                            | list item, has `link`, exact title                                             | link, badge `Опубліковано` or `Чернетка`                                                                                 |
| `CourseForm`      | `/admin/courses` (new), course page (edit)                                  | `main.locator("form")`, has `textbox` `Назва курсу`                            | title, description, category, checkbox `Опубліковано`, submit `Створити курс` or `Зберегти курс`                         |
| `OrderList`       | course page (chapters), chapter page (exercises)                            | `getByRole("list")` of its block                                               | number, title (a link for chapters only), buttons `↑ <title>` (not in the first), `↓ <title>` (not in the last)          |
| `ChapterForm`     | course page (new, inside the collapsed `Новий розділ`), chapter page (edit) | `main.locator("form")`, has `getByLabel("Назва розділу")`                      | title, `Опубліковано`; edit only: notes, video link, homework. Submit `Створити розділ` or `Зберегти розділ`             |
| `AttachmentItem`  | course page                                                                 | list item, has `link`, exact file name                                         | download link, button `Видалити файл` (native confirm)                                                                   |
| `ParticipantRow`  | course page                                                                 | list item in the block `Учасники (N)`, has `getByText(email, { exact: true })` | name, e-mail, button `Відкликати доступ` (native confirm)                                                                |
| `HomeworkReview`  | course page                                                                 | group in `Домашні роботи`, has `getByText` with `<name> · <chapter> ·`         | summary `<name> · <chapter> · <status>`, e-mail, answer, `Рішення`, `Коментар`, button `Зберегти перевірку`              |
| `ExerciseEditor`  | chapter page                                                                | group, has `getByText` `<title> · <type>` or `Нова вправа`, exact              | summary, exercise fields, submit `Зберегти вправу` or `Додати вправу`; existing only: `Видалити вправу` (native confirm) |

- `OrderList` is the whole list (`ol` in the block `Розділи` or `Вправи (N)`), checked on 2026-12-27. A title is the
  `li > span` (`<number>. <title>`): a moved item's row can also hold `Збережено`.
- `ChapterForm` uses `getByLabel` because `getByRole` doesn't find fields inside the collapsed `Новий розділ`.
- `HomeworkReview`: the name alone isn't enough, one student can submit homework for several chapters.

## Not extracted

- **Footer** (`contentinfo`): static text on every page, without links or actions.
- **Lesson navigation** (`complementary`), **lesson tabs**, **upload form**, **danger zones**: they are on one page, or
  hold a single button. Their locators belong to the page.
