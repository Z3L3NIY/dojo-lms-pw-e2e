# UI flows by area

Observed 2026-12-23. Names are accessible names, quoted exactly. `(source)` = read in the source, not observed.

## On every page

- Skip link `До вмісту` (first Tab stop) → `#main`.
- `banner` > `navigation` `Головна навігація`:
    - everyone: brand link (→ `/courses`), link `Курси`
    - guest: links `Увійти`, `Зареєструватися`
    - signed in: link `Моє навчання`, the user's name as plain text, button `Вийти`
    - admin: also link `Керування курсами`
- At 390 px wide all header links stay visible (there is no menu button), but the user's name is hidden.
- `<title>` is `Dojo LMS Lite` on every page. Identify pages by URL and `h1`.
- Unknown route, or a missing or hidden course or chapter: HTTP 404, `h1` `Сторінку не знайдено`, link
  `Повернутися до курсів →`.

**Forms.** While a request runs, the button is disabled and reads `Зачекайте…` (source). An error appears as
`role="alert"` inside the form. Success shows `role="status"` `Збережено`, if the form is still on the page. Saving
sends JSON, then refreshes the page data without a reload.

**Validation has two layers.** The browser blocks empty required fields, a bad e-mail and too short values with native
tooltips in the browser's own language: check `validationMessage`/`:invalid` and that no request was sent, never the
tooltip text. The server handles the rest and returns the messages below.

**Deletes** ask through a native `window.confirm`. Dismissing it changes nothing.

| Button              | Confirm text                         | Afterwards                           |
| ------------------- | ------------------------------------ | ------------------------------------ |
| `Видалити курс`     | `Видалити курс і всі його дані?`     | `/admin/courses`                     |
| `Видалити розділ`   | `Видалити розділ і його результати?` | the course's admin page              |
| `Видалити вправу`   | `Видалити вправу та її результати?`  | same page, `Вправи (N)` drops by 1   |
| `Видалити файл`     | `Видалити <file name>?`              | same page, file gone                 |
| `Відкликати доступ` | `Відкликати доступ для <email>?`     | same page, `Учасники (N)` drops by 1 |

## Sign-up

`/sign-up`, `h1` `Створити обліковий запис`. Fields `Ім’я`, `Email`, `Пароль`; button `Зареєструватися`; link
`Уже маєте обліковий запис? Увійти`. Success signs the student in and opens `/dashboard`.

| Input                                                                  | Blocked by | Result                        |
| ---------------------------------------------------------------------- | ---------- | ----------------------------- |
| Empty field, e-mail without `@`, name of 1 character, password under 8 | browser    | native tooltip                |
| Name of only spaces                                                    | server     | `Вкажіть ім’я`                |
| E-mail such as `a@b`                                                   | server     | `Вкажіть коректний email`     |
| E-mail already registered (any letter case)                            | server     | `Цей email уже зареєстровано` |

Limits: name 2–80, e-mail up to 254, password 8–128. The fields' `maxlength` stops longer input in the UI. Names are
trimmed and e-mails are stored in lower case.

## Sign-in, sign-out and session

`/sign-in`, `h1` `Увійти до навчання`. Fields `Email`, `Пароль`; button `Увійти`; link `Створити обліковий запис`.
Success opens `/dashboard`, whatever page the user came from.

- Wrong password and unknown e-mail give the same message: `Неправильний email або пароль`.
- The e-mail is not case-sensitive.
- 429 messages: `Забагато спроб. Повторіть через 15 хвилин` (over 20 requests for this e-mail),
  `Сервер зайнятий. Повторіть за кілька секунд` (over 2 password checks at once).
- `Вийти` → `/sign-in`. Going back doesn't reopen the dashboard.
- After sign-out in one tab, an open second tab keeps its content, but its next action shows
  `Увійдіть до облікового запису` and stays on the page.
- If the admin deletes the user, their next page load goes to `/sign-in`.

## Course catalog

`/courses`, `h1` `Курси`. A GET form: searchbox `Пошук`, combobox `Категорія` (`Усі категорії` + categories of
published courses), button `Знайти`, link `Скинути` (→ `/courses`). Filters are in the URL: `?q=…&category=…`.

- Each course is an `article`: category badge (`Навчання` when empty), `h2` with a link, the first 160 characters of the
  description as plain text, `Розділів: N` (published chapters only), link `Відкрити →`.
- Newest first, up to 200 (source). Drafts are never listed, not even for admins.
- `q` matches part of the title or description. See [search quirks](known-issues.md#q3-search-is-case-sensitive-for-cyrillic).
- Nothing found: `Курсів не знайдено. Спробуйте інший запит.`

## Course page and enrolment

`/courses/:courseId`. Link `← Усі курси`, category (`курс` when empty), `h1`, description as Markdown,
`h2` `Програма курсу` with published chapters numbered `01 /`, `02 /`. No chapters: `Розділи ще готуються.`

The `complementary` block depends on the visitor:

| Visitor                         | Shows                                      | Chapter titles |
| ------------------------------- | ------------------------------------------ | -------------- |
| Guest                           | link `Увійти для навчання` → `/sign-in`    | plain text     |
| Student, not enrolled           | button `Записатися на курс`                | plain text     |
| Student, enrolled; admin always | link `Перейти до навчання` → first chapter | links          |
| Enrolled, no published chapters | text `Ви записані на курс.`                | —              |

After `Записатися на курс` the page stays and the button is replaced by the link. There is no `Збережено`. Students
can't leave a course themselves.

## Dashboard and completion

`/dashboard`, `h1` `Моє навчання`, `Вітаємо, <name>. Продовжуйте з того місця, де зупинилися.`

- No courses: `Ви ще не записані на курси.` and link `Обрати курс →`.
- Each enrolled, published course is an `article`: badge `У процесі`/`Завершено`, `h2` title (not a link),
  `Завершено розділів: X / Y`, progressbar `Прогрес: <title>`, `N%`, link `Продовжити →`.
- `Продовжити →` always opens the **first** chapter, not the last visited one. Without chapters it opens the course page.
- Checked for one chapter with a quiz and homework: accepted homework only → 0%; and read → 0%; and quiz passed → 100%.

## Lesson

`/learn/:courseId/:chapterId`. Link `← Моє навчання`; `complementary` with `h2` `Розділи` and links `1. <title>` (the
current one has `aria-current="page"`); `article` with `h1` = chapter title and the tabs.

- Tablist `Матеріали розділу`. `Конспект` is always there; `Відео`, `ДЗ` and `Вправи` only if the chapter has them. The
  selected tab isn't in the URL: a reload goes back to `Конспект`.
- `Конспект`: Markdown notes (`Конспект ще готується.` when empty), then button `Позначити як прочитане`. After it:
  `✓ Конспект прочитано` and button `Скасувати позначку прочитання`, which undoes it.
- Raw HTML in Markdown is shown as text, not executed. GitHub tables work.
- `Відео`: link `Відкрити відео →` (new tab); URLs ending in mp4/webm/ogg also get a `<video>` player.
- Files: `h3` `Файли курсу` in the side block, only if there are any; links `<name> ↓` download the file under its
  original name.
- Bottom links: `← Попередній розділ` (not in the first chapter), `Наступний розділ →`, and in the last chapter
  `До результатів →` → `/dashboard`.

## Exercises

Tab `Вправи`. Each exercise is an `article` **inside the lesson's `article`**, with an `h3` title. Passed ones show
`✓ Виконано`. Result messages are `role="status"`, errors are `role="alert"`.

**Quiz**: group `Оберіть відповідь` with radios; button `Перевірити відповідь` is disabled until an option is chosen.
Right: `✓ Правильно!` Wrong: `Відповідь неправильна. Спробуйте ще раз.` Attempts are unlimited.

**JavaScript**: textbox `JavaScript` with the starter code; button `Запустити тести`. For `Сума двох чисел`:

| Code                      | Role     | Text                                                   |
| ------------------------- | -------- | ------------------------------------------------------ |
| `return a + b`            | `status` | `✓ Тест 1`, `✓ Тест 2`, `✓ Тест 3`, one per line       |
| `return a - b`            | `status` | `✗ Тест 1: очікується 5, отримано -1` … `✓ Тест 3`     |
| Starter code, unchanged   | `status` | `✗ Тест 1: очікується 5, отримано undefined` …         |
| No `solve`                | `alert`  | `Оголосіть функцію solve`                              |
| Syntax error              | `alert`  | the browser's own text, e.g. `Unexpected token ';'`    |
| `throw new Error("boom")` | `alert`  | `boom`                                                 |
| `while (true) {}`         | `alert`  | `Час виконання перевищено (5 секунд)`, after about 5 s |

- `const solve = (a, b) => …` works too. `solve` may be async (source).
- Values are compared as JSON: types and array order matter, object key order doesn't.
- When the code ends in an `alert`, nothing is sent to the server, so that code isn't saved (source).
- Syntax error texts come from the browser engine: match them loosely.

## Homework

Tab `ДЗ`: the task, textbox `Відповідь або посилання` (3–10 000 characters after trimming), button `Надіслати роботу`.
Too short after trimming: `Додайте відповідь або посилання`.

| Status     | Label                    | Student sees                                          |
| ---------- | ------------------------ | ----------------------------------------------------- |
| `PENDING`  | `Очікує перевірки`       | own text in the form, button `Надіслати повторно`     |
| `REVISION` | `Потрібне доопрацювання` | the same, plus the admin's comment                    |
| `ACCEPTED` | `Зараховано`             | `✓ Домашнє завдання зараховано`; no form, no own text |

## Admin: courses

`/admin/courses`, `h1` `Керування курсами`. `Усі курси`: links with a badge `Опубліковано`/`Чернетка`, newest first.
`Новий курс`: `Назва курсу` (2–180), `Опис курсу (Markdown)` (up to 10 000), `Категорія` (up to 80), checkbox
`Опубліковано`, button `Створити курс` → opens the new course's admin page. A title under 2 characters after trimming:
`Назва — щонайменше 2 символи`.

## Admin: one course

`/admin/courses/:courseId`, `h1` = title. The blocks have headings but **no `region` role**: find them by heading.

- `Налаштування курсу`: the same fields, button `Зберегти курс`. A published course also gets the link
  `Переглянути курс`.
- `Розділи`: numbered links with buttons `↑ <title>` and `↓ <title>` (no `↑` on the first, no `↓` on the last). The
  collapsed `Новий розділ` has only `Назва розділу`, `Опубліковано` and `Створити розділ` → opens the chapter's page.
- `Матеріали курсу`: file input `Файл до 5 MB`, button `Додати файл`; each file has a link and `Видалити файл`.
  Errors: `Дозволено PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP`, `Файл має бути від 1 байта до 5 MB`.
- `Домашні роботи`: `Робіт на перевірку поки немає.` or collapsed rows `<name> · <chapter> · <status label>`. Inside:
  e-mail, answer, combobox `Рішення` (`На доопрацювання`, preselected unless accepted, or `Зараховано`), textbox
  `Коментар`, button `Зберегти перевірку`. Revision without a comment: `Поясніть, що потрібно доопрацювати`. The row
  stays open after saving.
- `complementary`: `Учасники (N)`, `Email студента`, button `Додати учасника`; each participant has a name, e-mail and
  `Відкликати доступ`. Not registered: `Користувача з таким email не знайдено`.

## Admin: one chapter

`/admin/courses/:courseId/chapters/:chapterId`, `h1` = title, link `← До курсу`, link `Переглянути розділ` (lesson
preview, works for drafts).

- `Матеріали розділу`: `Назва розділу`, `Конспект (Markdown)` (up to 60 000), `Посилання на відео`,
  `Домашнє завдання (Markdown)`, `Опубліковано`, button `Зберегти розділ`. A URL that isn't http(s):
  `Потрібне HTTP або HTTPS посилання`.
- `Вправи (N)`: order buttons as for chapters, then one collapsed editor per exercise (`<title> · Тест` or
  `<title> · JavaScript`) and a collapsed `Нова вправа`.
- Exercise editor: `Назва вправи`, `Тип` (`Тест`, `JavaScript`), `Умова`, `Варіанти тесту (JSON масив рядків)`,
  `Правильна відповідь тесту (нумерація від 0)`, `Стартовий JavaScript — функція solve`, `Тести JavaScript (JSON)`,
  button `Додати вправу`/`Зберегти вправу`. All fields show for both types and have example values.
- Editor errors: `Некоректний JSON: options` (or `tests`; checked in the browser, nothing is sent),
  `Додайте 2–8 варіантів і правильний номер відповіді`, `Додайте хоча б один тест для solve(...args)`.
- After `Додати вправу` the form stays open and keeps its values, so its labels can repeat an open editor's labels.
  Scope to the collapsed block (`details`).
