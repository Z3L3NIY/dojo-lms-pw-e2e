# Known issues and quirks

Observed 2026-12-23; B2 and Q10 on 2026-12-25; B3 on 2026-12-26; B4 to B14 on 2026-12-27; B15 to B21 on
2026-12-28. **B** = confirmed app bug:
contradicts the docs, and the user has confirmed it. **Q** = quirk: works as built, or the docs don't say what is
right, but it breaks naive tests.

For a B item, write the test for the **documented** behaviour and mark it `test.fail()` with a comment naming the item.
Never assert the buggy behaviour as correct. When the app fixes it, the test starts to pass and Playwright reports that:
change `test.fail` to `test` and report it. For a Q item, write a normal test that follows its notes. Items are added,
changed and removed only with the user's approval. Numbers are never reused: B1, Q3, Q9 and Q11 are fixed in the app
(commit `2b14479` or earlier), and Q12 became B11.

## B2. The sign-up and sign-in forms cut long input without a message

The fields have `maxlength` (name 80, e-mail 254, password 128). Longer input is cut to the limit without a message, and
the form sends the cut value:

- Sign-up succeeds (201, `/dashboard`). An e-mail of 255 characters ending in `.test` creates an account with the address
  ending in `.tes`.
- Sign-in with a correct password of 128 characters plus extra ones succeeds (200, `/dashboard`). An e-mail of 255
  characters gives 401 and `Неправильний email або пароль`.

Expected (`lms.md` §Реєстрація, §Вхід): the form shows the API's error text, and no account is created or nobody is signed
in:

- name (sign-up only): `Не більше 80 символів: name`
- e-mail: `Вкажіть коректний email`
- password: `Не більше 128 символів: password`

While the bug exists, a sign-up test creates a user: register it for cleanup.

## B3. A solution that ends with a line comment is reported as having no `solve`

If the last line of the code has a `//` comment, on its own line or after the function, the exercise shows the alert
`Оголосіть функцію solve`. Nothing is run or saved. The cause is in `public/code-runner.html`: it appends its own code to
that line, so the comment swallows it (source).

Expected (`exercises.md` §JavaScript-задача, `lms.md` §Результат перевірки вправ): `solve` is declared, so it is run and
its results are shown. In all other tests, don't end the code with a `//` comment.

## B4. The video player check looks at the whole URL, not only its path

The app looks for `.mp4`, `.webm` or `.ogg` at the end of the URL or right before a `?` (source):

- `https://video.example.test/a.mp4#t=5` gets no player, only the link `Відкрити відео →`.
- `https://video.example.test/watch?file=a.mp4` gets a player.

Expected (`lms.md` §Основні правила): only the URL's path counts, so the first one gets a player and the second doesn't.
Both keep the link.

## B5. Blank notes leave the tab `Конспект` empty

Notes of only spaces, tabs or line breaks are saved unchanged, and the tab shows only the button
`Позначити як прочитане`.

Expected (`lms.md` §Вкладки розділу): such notes count as no notes, so the tab says `Конспект ще готується.` above the
button.

## B6. The course forms cut long input without a message

`Новий курс` and `Налаштування курсу` have `maxlength` (title 180, description 10 000, category 80). Longer input is cut
to the limit without a message, and the form saves the cut value.

Expected (`lms.md` §Керування курсами): the form shows the API's error text, and nothing is saved:

- title: `Не більше 180 символів: title`
- description: `Не більше 10000 символів: description`
- category: `Не більше 80 символів: category`

While the bug exists, a test of the create form creates a course: register it for cleanup.

## B7. The chapter and exercise forms cut long input without a message

`Новий розділ`, `Матеріали розділу`, `Нова вправа` and the exercise editors have `maxlength` (chapter: title 180, notes
60 000, homework 10 000; exercise: title 180, task 10 000, starter code 20 000). Longer input is cut to the limit without a
message, and the form saves the cut value with `Збережено`. The video link, options and tests aren't cut.

Expected (`lms.md` §Керування розділами і вправами): the form shows the API's error text, such as
`Не більше 60000 символів: notes`, and nothing is saved. The API's field names: `title`, `notes`, `homework`, `prompt`,
`starter`.

## B8. Saving an exercise without changes resets its results

Every successful save deletes all users' results for the exercise, in the editor and through PATCH, even when nothing was
changed.

Expected (`lms.md` §Збереження вправи): only a changed stored value resets the results, the title included. Outer spaces
in the title and the options (they are trimmed) and the formatting of the JSON aren't changes. Outer spaces in the task and
the starter code are.

## B9. A file name with an apostrophe is lost at download

A name with `'` (U+0027), such as `Пам'ятка.txt`, is saved under the file's ID, without an extension, from the lesson and
from the admin page. The app doesn't encode the `'` in `Content-Disposition` (source). `’` (U+2019) works.

Expected (`lms.md` §Файли курсу): the file is downloaded as `Пам'ятка.txt`. In all other tests, don't use `'` in file names.

## B10. A file name over 180 characters loses its extension

The app cuts the end of the whole name: 177 × `n` and `.txt` is stored ending in `.tx`.

Expected (`lms.md` §Довжина полів): the part before the extension is shortened, so the name is 176 × `n` and `.txt`.

## B11. A category that is no longer offered isn't shown in the filter

`/courses?category=<name>` with a name that no published course has shows `Курсів не знайдено. Спробуйте інший запит.`,
but `Категорія` shows `Усі категорії`, and `Знайти` then drops the filter. Also after Back, if the page is loaded again:
filter, `Знайти` with other filters, unpublish the category's last course, Back. After `Скинути`, Back shows the cached
page without the bug.

Expected (`lms.md` §Фільтри каталогу): `Категорія` shows the URL's category as selected, and `Знайти` keeps it.

## B12. The catalog card shows Markdown marks

The card prints the first 160 characters of the description as entered, with `##`, `**` and link addresses.

Expected (`lms.md` §Картка курсу в каталозі): the first 160 characters of the plain text; only a link's text is left. In
other tests, use a short plain description when checking the card.

## B13. The card of a course without a category shows `Навчання`

Expected (`lms.md` §Картка курсу в каталозі): `курс`. The course page correctly shows `// курс`.

## B14. Spaces around the search text count

`q=Playwright%20` doesn't find a course whose title and description have no space after that word.

Expected (`lms.md` §Фільтри каталогу): spaces at the start and end are ignored, and only spaces work like an empty `q`.

## B15. An address with an incomplete percent escape gives 500

`/courses/%E0%A4%A` and `/api/courses/%E0%A4%A` answer 500 `Internal Server Error` as plain text, without the security
headers.

Expected (`lms.md` §Метод і Content-Type, §Доступ до сторінок): 400 with the security headers. The API answers
`{"error":"Некоректна адреса"}`, and the page shows `Некоректна адреса`.

## B16. `progress` checks `done` before the session and access

`POST …/progress` with `{"done":"yes"}` gives a guest and an unenrolled student 400. With a valid body they get 401 and
403 as they should.

Expected (`lms.md` §Метод і Content-Type): the session and access come before the fields, so 401 and 403.

## B17. Any `Content-Type` that contains `application/json` is accepted

`text/plain; x=application/json` and `application/jsonx` are read as JSON.

Expected (`lms.md` §Метод і Content-Type): 415 `Потрібен application/json`. The type must be exactly `application/json`,
in lower case; only parameters after `;` may follow.

## B18. A form that opens another page can be sent twice

After the answer and before the next page opens, the button is active again, and the fields keep their values. In
`Новий курс`, a second click then creates a second course.

Expected (`lms.md` §Надсилання форм): the button stays inactive with `Зачекайте…` until the next page opens. This also
applies to sign-up, sign-in, sign-out, a new chapter, and deleting a course or a chapter.

## B19. Long words make pages scroll sideways on a phone

At 390 px, a course title of 40 × `щ` makes the course page 729 px too wide, and a file name of 60 characters makes the
lesson 70 px too wide. Chapter titles and categories do the same. Ordinary words of up to 20 letters fit, and so do file
names of up to 50 characters in the lesson and 34 on the admin course page.

Expected (`lms.md` §Навігація і доступність): long words wrap and don't widen the page. In other tests at phone width, use
ordinary titles and short file names.

## B20. The focus is lost after a button is pressed

After Enter on `Позначити як прочитане` or `Перевірити відповідь`, the focus is on `body`, because the button is disabled
while the request runs. The next Tab continues from the same place.

Expected (`lms.md` §Надсилання форм): if the pressed button is still on the page when the action ends, it has the focus,
even if its text has changed.

## B21. The upload button doesn't show that it is busy

While a file is uploaded, `Додати файл` is disabled but keeps its text.

Expected (`lms.md` §Надсилання форм): it shows `Зачекайте…`, like every other form.

## Q1. Extra `alert` on every page

Next.js adds a route announcer with `role="alert"` outside `main`. It is empty after a full load and holds the page's
heading after in-app navigation. Scope to `main`.

## Q2. Sign-in limits

See [api.md](api.md#accounts). Each run starts with a fresh database, so the counter starts at 0. With `workers: 2`,
one sign-in per worker fits. Parallel sign-ins inside one test don't. A test of the 20-request limit needs its own
e-mail; the address doesn't have to be registered.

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

`Рішення` starts at `На доопрацювання` for pending and returned work, and at `Зараховано` for accepted work. To accept
homework, choose `Зараховано` first. After a resubmission the old comment is gone. A review from an outdated page applies
to the answer stored at that moment (documented limitation): reload the admin page after a resubmission.

## Q8. `playwright-cli` and `window.confirm`

`run-code` stops with a "Modal state" result when a native confirm opens in the CLI's own page, even if the script
handles `dialog`. Use `dialog-accept`/`dialog-dismiss` between commands, or let the script open its own context with
`page.context().browser().newContext()`. Tests aren't affected.

## Q10. Some errors in forms aren't the app's own text

- **No response:** the form shows `Помилка мережі`, keeps the input and enables the button again. Check the text.
- **A response that isn't JSON, or is empty:** the form shows the browser's own English text, in Chromium
  `Unexpected token '<', "<h1>Bad gateway</h1>" is not valid JSON`. Check only that an alert appears.
- **JavaScript exercise, fully offline:** it shows `Час виконання перевищено (5 секунд)`, because the page that runs the
  code can't load. To get `Помилка мережі`, block only the `/attempt` request.
