# Known issues and quirks

Observed 2026-12-23. **B** = confirmed app bug: contradicts the docs, and the user has confirmed it. **Q** = quirk:
works as built, or the docs don't say what is right, but it breaks naive tests.

For a B item, write the test for the **documented** behaviour and mark it `test.fail()` with a comment naming the item.
Never assert the buggy behaviour as correct. When the app fixes it, the test starts to pass and Playwright reports that:
change `test.fail` to `test` and report it. For a Q item, write a normal test that follows its notes. Items are added,
changed and removed only with the user's approval.

## B1. Deleting a missing file returns 200

- **Docs:** a missing resource gives 404. **Observed:** `DELETE /api/courses/:id/attachments/<unknown>` returns
  `200 {"ok":true}`, also when repeated for a deleted file. Chapters, exercises, courses and users do return 404.
- **Impact:** a 200 doesn't prove that a file was deleted. Check that downloading it gives 404.

## Q1. Extra `alert` on every page

Next.js adds a route announcer with `role="alert"` outside `main`. It is empty after a full load and holds the page's
heading after in-app navigation. Scope to `main`.

## Q2. Sign-in limits

See [api.md](api.md#accounts). Each run starts with a fresh database, so the counter starts at 0. With `workers: 2`,
one sign-in per worker fits. Parallel sign-ins inside one test don't. A test of the 20-request limit needs its own
e-mail; the address doesn't have to be registered.

## Q3. Search is case-sensitive for Cyrillic

SQLite's `LIKE` ignores letter case only for Latin letters: `Перші` finds the demo course, `перші` and `ПЕРШІ` don't,
`javascript` does. `%` and `_` are wildcards, so searching for `%` returns every course. The docs don't cover this. If
you need a test for it, ask first which behaviour is wanted.

## Q4. Same text, different elements

- `Увійти`, `Зареєструватися`: header link and form button.
- `Опубліковано`: checkbox on admin forms and badge in the course list.
- Lesson: the exercises' `article`s are inside the lesson's `article`. Notes may start with their own `h1`, so there can
  be two: the chapter title and the notes' heading.
- Collapsed blocks (`Новий розділ`, `Нова вправа`, editors, homework rows) are `details`/`summary`. The summary has no
  button role: open it with `getByText`.

## Q5. Badges look upper case

`У процесі`, `Завершено` and similar labels are upper-cased by CSS. `toHaveText` reads the DOM text, so use the normal
case. `innerText` returns upper case.

## Q6. Expected console errors

Chromium logs every 4xx response as a console error (`Failed to load resource: …`). There is no favicon, so the first
page load may log a 404 for `/favicon.ico`. Negative tests need `ignoredConsoleErrors`.

## Q7. The review form preselects revision

`Рішення` starts at `На доопрацювання`. To accept homework, choose `Зараховано` first. After a resubmission the old
comment is gone.

## Q8. `playwright-cli` and `window.confirm`

`run-code` stops with a "Modal state" result when a native confirm opens in the CLI's own page, even if the script
handles `dialog`. Use `dialog-accept`/`dialog-dismiss` between commands, or let the script open its own context with
`page.context().browser().newContext()`. Tests aren't affected.

## Q9. A file well over 5 MB leaves the upload form stuck

- Worth reporting to the app's developers. The docs don't say what the form should do.
- **Observed in the UI:** with a 6 MB file, `Додати файл` stayed disabled for about 12 seconds, then showed
  `Failed to fetch`. At 20 MB there was still no message after 9 seconds. The server resets the connection before the
  browser reads the 413.
- Close to the limit it works: 5 MB + 1 byte → `Файл має бути від 1 байта до 5 MB`; 5 MB + 8193 bytes →
  `Завеликий запит`.
- **Impact:** use 5 MB + 1 byte for the size check. In API tests a 6 MB upload returned 413, but the next request on the
  same connection failed with `ECONNRESET`.

## Q10. Network errors are shown in English

- **Source:** the forms have the fallback `Помилка мережі`. **Observed:** a failed request shows the browser's own text,
  `Failed to fetch` in Chromium.
- **Impact:** in network failure tests, check that an alert appears and the button is enabled again, not its text.

## Q11. Some validation messages are in English

- **Observed in the API:** `Invalid input: expected string, received undefined` (missing field),
  `Too big: expected string to have <=128 characters`, `Invalid email address` (`students`). The docs don't mention
  them.
- The UI mostly prevents these cases. Two should be reachable there (not checked): more than 8 quiz options, and `a@b`
  as a participant's e-mail.
- **Impact:** in API tests, check the status and that `error` is a non-empty string, not the English text.
