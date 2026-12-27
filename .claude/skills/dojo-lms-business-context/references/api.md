# HTTP API

Observed 2026-12-23, and again 2026-12-25 where fixes changed the app, unless marked `(source)`. Contract: `docs/documentation/lms.md` in the app repo.

## Conventions

- Every method except GET and HEAD needs `Origin: <BASE_URL>`. JSON bodies need `Content-Type: application/json`,
  exactly and in lower case; parameters such as `charset` may follow. [Bug B17](known-issues.md): any type that contains
  this text is accepted.
- HEAD works on every GET route: same access checks, status, `Content-Type` and `Content-Disposition`, always an
  empty body.
- The session is the cookie `dojo_session`. Sign-in and sign-up set it.
- Errors are `{"error": "<message>"}`. All responses except 405, OPTIONS and the 308 below have
  `Cache-Control: private, no-store`.
- Pages, API and static files all have `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin` and
  `X-Frame-Options: SAMEORIGIN`. There is no CSP or HSTS header. Documented exception: the 308 that removes a trailing or
  doubled slash (`/courses/`, `//courses`, `/api/health/`) has none of them.
- Creating returns `201 {"id"}`, updating `200 {"id"}`, every other action `200 {"ok":true}`, unless noted below.
- `published` is sent as a boolean but returned as `0`/`1`. Convert it, and `options` and `tests` (returned as JSON
  strings), before you send an object that you read back in a PATCH; otherwise 400.
- **PATCH replaces the whole object**: fields you leave out are reset to defaults. `{title}` alone clears the
  description and category and **unpublishes** the course. This is documented.

**Order of checks**: Origin (403) → session (401) → role (403) → content type (415), size (413), JSON (400) → resource
(404) → fields (400). So a student sending an invalid body to an admin route gets 403, not 400.

Exceptions:

- `homework`, `progress` and `attempt` check content type (415), size (413) and JSON (400) before the session and access,
  and the fields after them. So a guest gets 400 for broken JSON, but 401 for a wrong field.
  [Bug B16](known-issues.md): `progress` checks `done` before the session.
- PATCH of a course, chapter or exercise checks the fields before that item: 400, not 404, for an unknown ID with an
  invalid title. Parents in the URL still come first (unknown course: 404).
- `students`, `reviews` and `reorder` (only that `ids` is a list) check fields before any resource.
- Uploads: Origin → 401 → 403 → 413 → 400 `Оберіть файл` → 404 → 400 size → 400 extension.
- A wrong Origin gives 403 even on unknown routes.
- Under some admin addresses rights are checked before the 404 for a method that the route lacks:
  `POST /api/courses/:id` gives a guest 401, a student 403 and an admin 404.

## General errors

| Status | When                                                                | Message                         |
| ------ | ------------------------------------------------------------------- | ------------------------------- |
| 400    | broken or empty JSON body                                           | `Некоректний JSON`              |
| 400    | incomplete percent escape in the address (bug B15)                  | `Некоректна адреса`             |
| 401    | no session, or an invalid one                                       | `Увійдіть до облікового запису` |
| 403    | missing or foreign `Origin`                                         | `Неприпустиме джерело запиту`   |
| 403    | student on an admin route                                           | `Потрібні права адміністратора` |
| 403    | student not enrolled                                                | `Спочатку запишіться на курс`   |
| 404    | unknown route, or a method it lacks                                 | `Маршрут не знайдено`           |
| 404    | missing or hidden course                                            | `Курс не знайдено`              |
| 404    | missing, hidden or other course's chapter                           | `Розділ не знайдено`            |
| 405    | `PUT` on any `/api/…`, before all checks                            | empty body                      |
| 413    | JSON body over 128 KiB (131072 bytes, not characters, are accepted) | `Завеликий запит`               |
| 415    | not `application/json`                                              | `Потрібен application/json`     |
| 500    | unexpected server error (source)                                    | `Не вдалося виконати дію`       |

## Accounts

| Request                     | Body                    | Success                                   | Specific errors                                                                    |
| --------------------------- | ----------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------- |
| `POST /api/auth/sign-up`    | `{name,email,password}` | `201 {"user":{id,name,email,role}}`       | 409 `Цей email уже зареєстровано`; 429                                             |
| `POST /api/auth/sign-in`    | `{email,password}`      | `200 {"user":{…}}`                        | 401 `Неправильний email або пароль`; 429                                           |
| `POST /api/auth/sign-out`   | none                    | `200 {"ok":true}`, also without a session | —                                                                                  |
| `DELETE /api/users/:userId` | none                    | `200 {"ok":true}`                         | 404 `Користувача не знайдено`; 409 `Ви не можете видалити власний обліковий запис` |
| `GET /api/health`           | —                       | `200 {"status":"ok"}`                     | —                                                                                  |

429 on sign-in and sign-up:

- `Забагато спроб. Повторіть через 15 хвилин`: from the 21st request for one e-mail, in any letter case, within 15
  minutes of the first. Sign-ups and successful sign-ins count; requests that get 400 don't, nor 403, 413 and 415.
- `Сервер зайнятий. Повторіть за кілька секунд`: when 2 other passwords are being checked. Of 4 parallel sign-ins, 2
  get it.

The cookie: `Max-Age=604800`, `Path=/`, `HttpOnly`, `SameSite=lax`; `Secure` only when the app runs on HTTPS. Sign-out ends
only the session of the request.

There is no endpoint that lists users. Take a user's `id` from the sign-up or sign-in response.

## Courses and enrolment

| Request                                       | Who    | Body                                     | Notes                                                                                                                                                                                                                              |
| --------------------------------------------- | ------ | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/courses?q=…`                        | anyone | —                                        | Array of published courses with `chapter_count` (published chapters only), `[]` without matches. No category parameter. If `q` is repeated, the first counts. Spaces around `q` are ignored, except for [bug B14](known-issues.md) |
| `GET /api/courses/:id`                        | anyone | —                                        | `{course,enrolled,chapters:[{id,title}]}`; published chapters only. `enrolled` means access to the lessons, not enrolment: always `true` for admins. Drafts: 404, admins too                                                       |
| `GET /api/admin/courses[/:id]`                | admin  | —                                        | Array, newest first, or `{course,chapters}` with drafts and full fields                                                                                                                                                            |
| `POST /api/courses`, `PATCH /api/courses/:id` | admin  | `{title,description,category,published}` | Only `title` is required                                                                                                                                                                                                           |
| `DELETE /api/courses/:id`                     | admin  | none                                     | Also removes its chapters, exercises, files, enrolments, progress, attempts and homework. Repeating it: 404                                                                                                                        |
| `POST /api/courses/:id/enroll`                | user   | none                                     | Repeating it: 200. Draft: 404                                                                                                                                                                                                      |
| `POST /api/courses/:id/students`              | admin  | `{email}`                                | Works for drafts and admins, in any letter case; repeating it: 200. Unknown e-mail: 404 `Користувача з таким email не знайдено`                                                                                                    |
| `DELETE /api/courses/:id/students`            | admin  | `{email}` (JSON body required)           | Any letter case; 200 even if the user wasn't enrolled. Unknown e-mail: the same 404                                                                                                                                                |

## Chapters and exercises

Paths start with `/api/courses/:courseId/chapters`.

| Request                                                 | Who             | Body                                               | Notes                                                                                                                                       |
| ------------------------------------------------------- | --------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST …`, `PATCH …/:chapterId`                          | admin           | `{title,notes,video_url,homework,published}`       | Only `title` is required. New chapters go last. `homework` of only whitespace is stored as `""`, other text unchanged                       |
| `DELETE …/:chapterId`                                   | admin           | none                                               | Also removes its exercises, read marks, attempts and homework. Repeating it: 404 `Розділ не знайдено`                                       |
| `GET …/:chapterId`                                      | enrolled, admin | —                                                  | Player: `{chapter,course,chapters,exercises,read,submission}`. No quiz `answer`; `tests` are included                                       |
| `GET /api/admin/courses/:courseId/chapters/:chapterId`  | admin           | —                                                  | `{chapter,exercises}` with answers                                                                                                          |
| `POST …/reorder`, `POST …/:chapterId/exercises/reorder` | admin           | `{ids:[…]}`                                        | All IDs, once each; otherwise 400 `Порядок має містити всі елементи без повторів`                                                           |
| `POST …/:chapterId/exercises`, `PATCH …/exercises/:id`  | admin           | `{title,kind,prompt,options,answer,starter,tests}` | Required: `title`, `kind`, `prompt` (1–10 000). `starter` defaults to `""`. PATCH deletes all attempts at it, even without changes (bug B8) |
| `DELETE …/:chapterId/exercises/:id`                     | admin           | none                                               | Removes only it and its attempts. Missing: 404 `Вправу не знайдено`                                                                         |

In player and admin responses, `options` and `tests` are **JSON strings**, not arrays.

## Learning

Paths start with `/api/courses/:courseId/chapters/:chapterId`. For enrolled students and admins.

Drafts, for students: these requests, reading the chapter and downloading a course file answer 404 `Курс не знайдено` in a
draft course, also without enrolment (checked before it). In a draft chapter of a published course, the chapter requests
answer 404 `Розділ не знайдено` to enrolled students and 403 to others.

| Request                             | Body                                  | Success                                 | Errors                                                                                                                          |
| ----------------------------------- | ------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `POST …/progress`                   | `{done:true}`; `false` undoes it      | `{"ok":true}`                           | 400 if not a boolean                                                                                                            |
| `POST …/exercises/:id/attempt` quiz | `{answer:0}`                          | `{"passed":true}` or `{"passed":false}` | 400 `Оберіть відповідь` for `null`, a string or an index out of range                                                           |
| `POST …/exercises/:id/attempt` code | `{code,passed}`                       | `{"passed":<what you sent>}`            | 400 `Некоректний результат виконання`, also for code over 20 000 characters                                                     |
| `POST …/homework`                   | `{content}` (3–10 000 after trimming) | `{"ok":true}`                           | 400 `Додайте відповідь або посилання`, `Для цього розділу немає ДЗ`; 409 `Робота вже очікує перевірки`, `Роботу вже зараховано` |

`{"passed":false}` after an earlier pass describes this attempt only: the player still returns `passed: 1`.

Homework is checked in this order: access, the chapter has homework, the answer (400), its status (409). So a too short
answer to pending homework gives 400. A 409 changes nothing. A resubmission after `REVISION` clears the comment.

**Review**: `PATCH /api/courses/:courseId/reviews/:submissionId` (admin), `{status:"ACCEPTED"|"REVISION",feedback}`.
Revision without feedback: 400 `Поясніть, що потрібно доопрацювати`. A missing `feedback` counts as empty: `ACCEPTED`
clears the saved comment, `REVISION` gives 400. Submission missing, or another course's: 404 `Роботу не знайдено`. Fields
are checked before the submission is looked up. No admin endpoint lists submissions: take the ID from the student's
player response (`submission.id`).

## Files

`/api/courses/:courseId/attachments[/:fileId]`

- `POST` (admin): multipart, field `file`, 1 byte to 5 MiB. Extensions: pdf, txt, md, csv, json, png, jpg, jpeg, zip,
  in any letter case. Only the extension is checked, not the content, and a file named just `.txt` is accepted. Returns
  `201 {"id"}`.
- Names: `/` and `\` become `_`. A name over 180 characters is shortened and should keep its extension
  ([bug B10](known-issues.md)). Names may repeat: each upload is a separate file and never replaces another.
- Errors, all 400: `Оберіть файл` (no file in `file`, not a multipart form, a broken form, no body),
  `Файл має бути від 1 байта до 5 MB`, `Дозволено PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP`.
- A body over 5 MiB + 8 KiB (5 251 072 bytes): 413 `Завеликий запит`. The server stops reading, so the client may get
  `ECONNRESET` instead: seen at 20 MB, not at 6 MB. Test the limit with 1 byte over it.
- `GET` (enrolled, admin): `application/octet-stream`, `Content-Disposition: attachment; filename*=UTF-8''…`,
  `X-Content-Type-Options: nosniff`. Missing, or another course's: 404 `Файл не знайдено`.
- `DELETE` (admin): unknown, already deleted, or another course's file (which is kept): 404 `Файл не знайдено`.
- Unknown course: 404 `Курс не знайдено` for `GET`, `DELETE` and a `POST` with a file. A `POST` without a file gives
  400 `Оберіть файл`.
- No endpoint lists files: keep the ID from the upload.

## Field validation (400)

Only the first error is returned, and nothing is saved.

| Field                               | Rule                                                                      | Message                                              |
| ----------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------- |
| `email` (everywhere)                | valid, without spaces around it; sign-up and sign-in also reject over 254 | `Вкажіть коректний email`                            |
| `password`                          | 8–128                                                                     | under 8: `Пароль — щонайменше 8 символів`            |
| `name`                              | 2–80 after trimming                                                       | under 2: `Вкажіть ім’я`                              |
| `title` (course, chapter, exercise) | 2–180 after trimming                                                      | under 2: `Назва — щонайменше 2 символи`              |
| `video_url`                         | empty or http(s) without a user name or password, up to 2000              | `Потрібне HTTP або HTTPS посилання`                  |
| QUIZ `options`, `answer`            | 2–8 options, `answer` is a valid index                                    | `Додайте 2–8 варіантів і правильний номер відповіді` |
| CODE `tests`                        | 1–30, up to 10 inputs each                                                | none: `Додайте хоча б один тест для solve(...args)`  |

Everything else has a shared message. `<field>` is a path with indexes from 0, such as `tests.0.input`.

| Problem                                 | Message                                                                                            |
| --------------------------------------- | -------------------------------------------------------------------------------------------------- |
| body isn't an object                    | `Потрібен JSON-об’єкт`; an item of `tests`: `Потрібен JSON-об’єкт: tests.0`                        |
| missing field                           | `Обов’язкове поле: <field>`                                                                        |
| wrong type                              | `Потрібен текст: <field>`, `Потрібен масив: <field>`, `Потрібне значення true або false: <field>`  |
| `answer` isn't a number, or not a whole | `Потрібне число: answer`, `Потрібне ціле число: answer`                                            |
| `answer` below 0, above 7               | `Число має бути не менше 0: answer`, `Число має бути не більше 7: answer`                          |
| empty `prompt` or option                | `Поле не може бути порожнім: <field>`                                                              |
| too long                                | `Не більше N символів: <field>`, N without separators (`10000`)                                    |
| too many `tests` or inputs              | `Не більше 30 елементів: tests`, `Не більше 10 елементів: tests.0.input`                           |
| unknown `kind`, `status`                | `Потрібне одне зі значень QUIZ, CODE: kind`, `Потрібне одне зі значень ACCEPTED, REVISION: status` |
| anything else (source)                  | `Перевірте поле: <field>`                                                                          |

Maximum lengths not listed above: `description`, `homework`, `prompt` and `content` 10 000; `notes` 60 000; `starter`
20 000; `feedback` 5000; an option 1000; `category` 80. `q` is cut to 100 characters without an error.
