# UI flows by area

Observed 2026-12-23, and again 2026-12-25 where fixes changed the app. Names are accessible names, quoted exactly. `(source)` = read in the source, not observed.

## On every page

- Skip link `До вмісту`: the first Tab stop, visible only while it has the focus. Enter on it moves past the header: the
  next Tab goes to the first interactive element in `main`.
- `banner` > `navigation` `Головна навігація`:
    - everyone: brand link (→ `/courses`), link `Курси`
    - guest: links `Увійти`, `Зареєструватися`
    - signed in: link `Моє навчання`, the user's name as plain text, button `Вийти`
    - admin: also link `Керування курсами`
- At 390 px wide all header links stay visible (there is no menu button), but the user's name is hidden. No page scrolls
  sideways, except with very long words ([bug B19](known-issues.md)).
- `<title>` is `Dojo LMS Lite` on every page. Identify pages by URL and `h1`.
- Unknown route, or a missing or hidden course or chapter: HTTP 404, `h1` `Сторінку не знайдено`, link
  `Повернутися до курсів →`.
- A page that fails on the server: `Не вдалося завантажити сторінку` with `Спробувати ще раз` (source). No known action
  leads to it.

**Forms.** While a request runs, the button is disabled and reads `Зачекайте…` (exercises: `Перевіряємо…`), and a second
click or Enter sends nothing. Exceptions, all in [known issues](known-issues.md): the upload button keeps its text (B21),
a form that opens another page enables its button too early (B18), and the focus is lost from the button (B20). An error
appears as `role="alert"` inside the form. Success shows `role="status"` `Збережено`, if the form is still on the page. Saving
sends JSON, then refreshes the page data without a reload. After an error the input, chosen file and code stay, and the
button is enabled again. Without a response the error is `Помилка мережі`; see
[Q10](known-issues.md#q10-some-errors-in-forms-arent-the-apps-own-text) for the exceptions.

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

Limits: name 2–80, e-mail up to 254, password 8–128. The fields' `maxlength` cuts longer input without a
message ([bug B2](known-issues.md)). Names are trimmed and e-mails are stored in lower case.

## Sign-in, sign-out and session

`/sign-in`, `h1` `Увійти до навчання`. Fields `Email`, `Пароль`; button `Увійти`; link `Створити обліковий запис`.
Success opens `/dashboard`, whatever page the user came from.

- Wrong password and unknown e-mail give the same message: `Неправильний email або пароль`.
- The e-mail is not case-sensitive.
- Limits: e-mail up to 254, password 8–128. As at sign-up, the fields' `maxlength` cuts longer input without a message
  ([bug B2](known-issues.md)).
- Too many sign-ins give one of two 429 messages: see [api.md](api.md#accounts).
- `Вийти` → `/sign-in`. Going back to a protected page ends on `/sign-in` and never shows its content or the user's
  name. Only the address may show the protected page for a moment.
- After sign-out in one tab, an open second tab keeps its content, also the name and `Вийти` in the header. Its next
  action that needs a session gets 401, shows `Увійдіть до облікового запису` and stays on the page, with the button
  enabled again. After a reload a public page shows the guest header, and a protected page goes to `/sign-in`.
- If the admin deletes the user, their next page load goes to `/sign-in`.
- An invalid `dojo_session` cookie (made-up, changed, malformed or empty) means the same as no session: public pages show
  the guest header, protected pages go to `/sign-in`, and signing in or up works as usual. The app doesn't delete the
  rejected cookie: the next sign-in or sign-up replaces it, and sign-out deletes it.

## Course catalog

`/courses`, `h1` `Курси`. A GET form: searchbox `Пошук`, combobox `Категорія` (`Усі категорії` + categories of
published courses), button `Знайти`, link `Скинути` (→ `/courses`). Filters are in the URL: `?q=…&category=…`.
A category that only draft courses have isn't offered to anyone, admins included.

- Each course is an `article`: category badge (`курс` when empty, except for bug B13), `h2` with a link, the first 160
  characters of the description as plain text without Markdown marks (except for bug B12), `Розділів: N` (published
  chapters only), link `Відкрити →`. Both links open the course page. Bugs: [known-issues.md](known-issues.md).
- Newest first, up to 200 (source). Drafts are never listed, not even for admins.
- `q` matches part of the title or description, in any letter case, also Cyrillic. `%` and `_` are normal characters.
  Spaces at the start and end are ignored, except for bug B14.
- If a parameter is repeated, only its first value counts, even an empty one.
- After `Знайти`, Back and Forward the fields show the URL's filters (bug B11: not for a
  category that is no longer offered). `Скинути` also clears values that weren't submitted.
- Nothing found: `Курсів не знайдено. Спробуйте інший запит.`

## Course page and enrolment

`/courses/:courseId`. Link `← Усі курси`, category (`курс` when empty), `h1`, description as Markdown,
`h2` `Програма курсу` with published chapters numbered `01 /`, `02 /`. No chapters: `Розділи ще готуються.`

The `complementary` block depends on the visitor:

| Visitor                                       | Shows                                      | Chapter titles |
| --------------------------------------------- | ------------------------------------------ | -------------- |
| Guest                                         | link `Увійти для навчання` → `/sign-in`    | plain text     |
| Student, not enrolled                         | button `Записатися на курс`                | plain text     |
| Student, enrolled; admin always               | link `Перейти до навчання` → first chapter | links          |
| Enrolled, or any admin; no published chapters | text `Ви записані на курс.`                | —              |

After `Записатися на курс` the page stays and the button is replaced by the link. There is no `Збережено`. Students
can't leave a course themselves.

## Dashboard and completion

`/dashboard`, `h1` `Моє навчання`, `Вітаємо, <name>. Продовжуйте з того місця, де зупинилися.`

- No courses: `Ви ще не записані на курси.` and link `Обрати курс →`.
- Each enrolled, published course is an `article`: badge `У процесі`/`Завершено`, `h2` title (not a link),
  `Завершено розділів: X / Y`, progressbar `Прогрес: <title>`, `N%`, link `Продовжити →`.
- `Продовжити →` opens the first published chapter, in course order, where the student still has something to do: unread,
  an exercise not passed, or homework not submitted or in `REVISION`. If only `PENDING` homework is left, the first
  chapter that waits for a review; if everything is complete, the first chapter; without chapters, the course page.
- Checked for one chapter with a quiz and homework: accepted homework only → 0%; and read → 0%; and quiz passed → 100%.

## Lesson

`/learn/:courseId/:chapterId`. Link `← Моє навчання`; `complementary` with `h2` `Розділи` and links `1. <title>` (drafts
only for the admin; only the current one has `aria-current="page"`); `article` with `h1` = chapter title and the tabs.

- Tablist `Матеріали розділу`. `Конспект` is always there; `Відео`, `ДЗ` and `Вправи` only if the chapter has them. The
  selected tab isn't in the URL: a reload goes back to `Конспект`. Opening another tab discards unsent homework, code and
  quiz choices.
- Tabs with the keyboard: the list is one Tab stop, on the open tab. Left/Right (wrap around), Home and End only move the
  focus; Enter or Space opens the tab and keeps the focus on it. Closed tabs have an empty hidden `tabpanel`.
- `Конспект`: Markdown notes (`Конспект ще готується.` when empty; whitespace only should count as empty,
  see B5 in [known-issues.md](known-issues.md)), then button `Позначити як прочитане`, also without notes. After it:
  `✓ Конспект прочитано` and button `Скасувати позначку прочитання`, which undoes it.
- Raw HTML in Markdown is shown as text, not executed. `javascript:` links get an empty `href` and never run. GitHub
  tables work. Headings keep their level, so `# …` adds a second `h1`.
- `Відео`: link `Відкрити відео →` (new tab) for every video. A URL whose path ends in `.mp4`, `.webm` or `.ogg`, in any
  letter case, also gets a `<video>` player. Wrong for some URLs with `#` or `?`: B4 in
  [known-issues.md](known-issues.md).
- Files: `h3` `Файли курсу` in the side block, only if there are any; the same list in every published lesson. Links
  `<name> ↓` download the file under its original name, except for bugs B9 and B10 in
  [known-issues.md](known-issues.md). Sorted by name, by character code: `ONE.PNG`, `a-first.md`, `Конспект.txt`.
- Bottom links: `← Попередній розділ` (not in the first chapter), `Наступний розділ →`, and in the last chapter
  `До результатів →` → `/dashboard`.
- A page that was open when the student's access was revoked keeps its content. Actions on it aren't saved and show the
  alert `Спочатку запишіться на курс`; a reload goes to `/courses`.

## Exercises

Tab `Вправи`. Each exercise is an `article` **inside the lesson's `article`**, with an `h3` title. Passed ones show
`✓ Виконано`. Result messages are `role="status"`, errors are `role="alert"`. While an attempt runs, the button is
disabled and reads `Перевіряємо…` (source).

**Quiz**: group `Оберіть відповідь` with radios; button `Перевірити відповідь` is disabled until an option is chosen.
Right: `✓ Правильно!` Wrong: `Відповідь неправильна. Спробуйте ще раз.` Attempts are unlimited.

**JavaScript**: textbox `JavaScript` with the starter code; button `Запустити тести`. For `Сума двох чисел`:

| Code                          | Role     | Text                                                   |
| ----------------------------- | -------- | ------------------------------------------------------ |
| `return a + b`                | `status` | `✓ Тест 1`, `✓ Тест 2`, `✓ Тест 3`, one per line       |
| `return a - b`                | `status` | `✗ Тест 1: очікується 5, отримано -1` … `✓ Тест 3`     |
| Starter code, unchanged       | `status` | `✗ Тест 1: очікується 5, отримано undefined` …         |
| No `solve`                    | `alert`  | `Оголосіть функцію solve`                              |
| Syntax error                  | `alert`  | the browser's own text, e.g. `Unexpected token ';'`    |
| `throw new Error("boom")`     | `alert`  | `boom`                                                 |
| `throw "plain"`               | `alert`  | `Помилка виконання`                                    |
| `//` comment on the last line | `alert`  | `Оголосіть функцію solve` ([bug B3](known-issues.md))  |
| `while (true) {}`             | `alert`  | `Час виконання перевищено (5 секунд)`, after about 5 s |

- `const solve = (a, b) => …` works too. `solve` may be async; the wait counts towards the 5 seconds.
- Values are compared as JSON: types and array order matter, object key order doesn't. `NaN` and `Infinity` count as
  `null`.
- After a reload the last submitted code or quiz choice is back, right or wrong, without its result message.
- The textbox holds 20 000 characters. Longer input is cut without a message (documented).
- When the code ends in an `alert`, nothing is sent to the server, so that code isn't saved.
- Student code has no network, page or storage access: `fetch` fails, `document` and `localStorage` are undefined. A
  blocked `fetch` logs no console error, but Playwright sees it as a failed request (`csp`).
- Syntax error texts come from the browser engine: match them loosely.

## Homework

Tab `ДЗ`: the task, textbox `Відповідь або посилання` (3–10 000 characters after trimming), button `Надіслати роботу`.
Too short after trimming: `Додайте відповідь або посилання`.

| Status     | Label                    | Student sees                                                                       |
| ---------- | ------------------------ | ---------------------------------------------------------------------------------- |
| `PENDING`  | `Очікує перевірки`       | own text as plain text (no Markdown, HTML or links); no form, no button            |
| `REVISION` | `Потрібне доопрацювання` | the admin's comment, the form with the own text, button `Надіслати повторно`       |
| `ACCEPTED` | `Зараховано`             | the admin's comment, if any, `✓ Домашнє завдання зараховано`; no form, no own text |

On an outdated page, such as a second tab, sending pending homework again shows `Робота вже очікує перевірки` and keeps
the text. After a reload the page shows the pending view.

The admin's comment is plain text and keeps its line breaks. `toHaveText` with a string ignores the difference between a
line break and a space.

## Admin: courses

`/admin/courses`, `h1` `Керування курсами`. `Усі курси`: links with a badge `Опубліковано`/`Чернетка`, newest first.
`Новий курс`: `Назва курсу` (2–180), `Опис курсу (Markdown)` (up to 10 000), `Категорія` (up to 80), checkbox
`Опубліковано`, button `Створити курс` → opens the new course's admin page. A title under 2 characters after trimming:
`Назва — щонайменше 2 символи`. The fields' `maxlength` cuts longer input without a message
([bug B6](known-issues.md)). An empty list says `Створіть перший курс.` (source).

## Admin: one course

`/admin/courses/:courseId`, `h1` = title, link `← Керування курсами`. The blocks have headings but **no `region` role**:
find them by heading. Without content, the lists of chapters and files are empty and have no text.

- `Налаштування курсу`: the same fields, button `Зберегти курс`. A published course also gets the link
  `Переглянути курс`.
- `Розділи`: numbered links with buttons `↑ <title>` and `↓ <title>` (no `↑` on the first, no `↓` on the last). The
  buttons move one place and save at once; students get the new order. The collapsed `Новий розділ` has only
  `Назва розділу`, `Опубліковано` and `Створити розділ` → opens the chapter's page.
- `Матеріали курсу`: file input `Файл до 5 MB`, button `Додати файл`; each file has a link and `Видалити файл`.
  The order is the same as in the lesson. After an upload the file appears and the field empties, without `Збережено`.
  Errors: `Дозволено PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP` from the server; `Файл має бути від 1 байта до 5 MB` at once,
  without a request, so don't wait for a response.
- `Домашні роботи`: `Робіт на перевірку поки немає.` or collapsed rows `<name> · <chapter> · <status label>`. Inside:
  e-mail, answer, combobox `Рішення` (`На доопрацювання`, preselected unless accepted, or `Зараховано`), textbox
  `Коментар`, button `Зберегти перевірку`. Revision without a comment: `Поясніть, що потрібно доопрацювати`. The row
  stays open after saving. Latest change first (a submission or a review), reviewed work included. `Коментар` has the
  last saved comment, and changing `Рішення` doesn't clear it. A save shows `Збережено`.
- `complementary`: `Учасники (N)`, `Email студента`, button `Додати учасника`; each participant has a name, e-mail and
  `Відкликати доступ`. Not registered: `Користувача з таким email не знайдено`; `a@b`: `Вкажіть коректний email`.
  After an add, also of an existing participant, the form shows `Збережено` and keeps the e-mail until a reload. The
  browser trims spaces around the e-mail and blocks an empty value or one without `@`.
- `Видалення курсу`: text `Курс, розділи, файли та всі результати буде видалено.`, button `Видалити курс`, confirm
  `Видалити курс і всі його дані?` → `/admin/courses`.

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
  button `Додати вправу`/`Зберегти вправу`. All fields show for both types. `Нова вправа` has example values, and an
  example starter that is saved unless it's changed. An existing exercise shows its stored starter, even an empty one.
- Editor errors: `Некоректний JSON: options` (or `tests`; checked in the browser, nothing is sent),
  `Додайте 2–8 варіантів і правильний номер відповіді`, `Додайте хоча б один тест для solve(...args)`.
- After `Додати вправу` the form stays open and keeps its values: another click adds the same exercise again, and its
  labels can repeat an open editor's labels. Scope to the collapsed block (`details`).
- All forms for chapters and exercises cut long input without a message ([bug B7](known-issues.md)). Saving an exercise
  resets its results even without changes ([bug B8](known-issues.md)).
