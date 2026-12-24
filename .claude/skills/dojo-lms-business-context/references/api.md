# HTTP API

Observed 2026-12-23 unless marked `(source)`. Contract: `docs/documentation/lms.md` in the app repo.

## Conventions

- Every method except GET needs `Origin: <BASE_URL>`. JSON bodies need `Content-Type: application/json`.
- The session is the cookie `dojo_session`. Sign-in and sign-up set it.
- Errors are `{"error": "<message>"}`. All responses have `Cache-Control: private, no-store`.
- Creating returns `201 {"id"}`, updating `200 {"id"}`, every other action `200 {"ok":true}`, unless noted below.
- `published` is sent as a boolean but returned as `0`/`1`.
- **PATCH replaces the whole object**: fields you leave out are reset to defaults. `{title}` alone clears the
  description and category and **unpublishes** the course. This is documented.

**Order of checks**: Origin (403) → session (401) → role (403) → content type (415), size (413), JSON (400) → resource
(404) → fields (400). So a student sending an invalid body to an admin route gets 403, not 400.

Exceptions:

- `homework`, `progress` and `attempt` check content type, size and JSON before the session, and `progress` also checks
  `done`. A guest sending a bad body gets 400 or 415, not 401.
- PATCH of a course, chapter or exercise checks the fields before that item: 400, not 404, for an unknown ID with an
  invalid title. Parents in the URL still come first (unknown course: 404).
- `students`, `reviews` and `reorder` (only that `ids` is a list) check fields before any resource. An upload without
  `file` gives 400 even for an unknown course.
- A wrong Origin gives 403 even on unknown routes.

## General errors

| Status | When                                      | Message                         |
| ------ | ----------------------------------------- | ------------------------------- |
| 400    | broken or empty JSON body                 | `Некоректний JSON`              |
| 401    | no session, or an invalid one             | `Увійдіть до облікового запису` |
| 403    | missing or foreign `Origin`               | `Неприпустиме джерело запиту`   |
| 403    | student on an admin route                 | `Потрібні права адміністратора` |
| 403    | student not enrolled                      | `Спочатку запишіться на курс`   |
| 404    | unknown route                             | `Маршрут не знайдено`           |
| 404    | missing or hidden course                  | `Курс не знайдено`              |
| 404    | missing, hidden or other course's chapter | `Розділ не знайдено`            |
| 405    | method the app doesn't export (PUT)       | empty body                      |
| 413    | JSON body over 128 KiB                    | `Завеликий запит`               |
| 415    | not `application/json`                    | `Потрібен application/json`     |

## Accounts

| Request                     | Body                    | Success                                   | Specific errors                                                                    |
| --------------------------- | ----------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------- |
| `POST /api/auth/sign-up`    | `{name,email,password}` | `201 {"user":{id,name,email,role}}`       | 409 `Цей email уже зареєстровано`; 429                                             |
| `POST /api/auth/sign-in`    | `{email,password}`      | `200 {"user":{…}}`                        | 401 `Неправильний email або пароль`; 429                                           |
| `POST /api/auth/sign-out`   | none                    | `200 {"ok":true}`, also without a session | —                                                                                  |
| `DELETE /api/users/:userId` | none                    | `200 {"ok":true}`                         | 404 `Користувача не знайдено`; 409 `Ви не можете видалити власний обліковий запис` |
| `GET /api/health`           | —                       | `200 {"status":"ok"}`                     | —                                                                                  |

429 on sign-in and sign-up:

- `Забагато спроб. Повторіть через 15 хвилин`: from the 21st request for one e-mail within 15 minutes. Sign-ups and
  successful sign-ins count.
- `Сервер зайнятий. Повторіть за кілька секунд`: when 2 other passwords are being checked. Of 4 parallel sign-ins, 2
  get it.

There is no endpoint that lists users. Take a user's `id` from the sign-up or sign-in response.

## Courses and enrolment

| Request                                       | Who    | Body                                     | Notes                                                                                                                               |
| --------------------------------------------- | ------ | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/courses?q=…`                        | anyone | —                                        | Array of published courses with `chapter_count`. No category parameter                                                              |
| `GET /api/courses/:id`                        | anyone | —                                        | `{course,enrolled,chapters:[{id,title}]}`; published chapters only. `enrolled` is always `true` for admins. Drafts: 404, admins too |
| `GET /api/admin/courses[/:id]`                | admin  | —                                        | Array, or `{course,chapters}` with drafts and full fields                                                                           |
| `POST /api/courses`, `PATCH /api/courses/:id` | admin  | `{title,description,category,published}` | Only `title` is required                                                                                                            |
| `DELETE /api/courses/:id`                     | admin  | none                                     | Repeating it: 404                                                                                                                   |
| `POST /api/courses/:id/enroll`                | user   | none                                     | Repeating it: 200. Draft: 404                                                                                                       |
| `POST /api/courses/:id/students`              | admin  | `{email}`                                | Works for drafts; repeating it: 200. Unknown e-mail: 404 `Користувача з таким email не знайдено`                                    |
| `DELETE /api/courses/:id/students`            | admin  | `{email}` (JSON body required)           | 200 even if the user wasn't enrolled                                                                                                |

## Chapters and exercises

Paths start with `/api/courses/:courseId/chapters`.

| Request                                                 | Who             | Body                                               | Notes                                                                                                 |
| ------------------------------------------------------- | --------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `POST …`, `PATCH …/:chapterId`                          | admin           | `{title,notes,video_url,homework,published}`       | Only `title` is required. New chapters go last                                                        |
| `DELETE …/:chapterId`                                   | admin           | none                                               |                                                                                                       |
| `GET …/:chapterId`                                      | enrolled, admin | —                                                  | Player: `{chapter,course,chapters,exercises,read,submission}`. No quiz `answer`; `tests` are included |
| `GET /api/admin/courses/:courseId/chapters/:chapterId`  | admin           | —                                                  | `{chapter,exercises}` with answers                                                                    |
| `POST …/reorder`, `POST …/:chapterId/exercises/reorder` | admin           | `{ids:[…]}`                                        | All IDs, once each; otherwise 400 `Порядок має містити всі елементи без повторів`                     |
| `POST …/:chapterId/exercises`, `PATCH …/exercises/:id`  | admin           | `{title,kind,prompt,options,answer,starter,tests}` | Required: `title`, `kind`, `prompt` (1–10 000). PATCH deletes all attempts at it                      |
| `DELETE …/:chapterId/exercises/:id`                     | admin           | none                                               | Missing: 404 `Вправу не знайдено`                                                                     |

In player and admin responses, `options` and `tests` are **JSON strings**, not arrays.

## Learning

Paths start with `/api/courses/:courseId/chapters/:chapterId`. For enrolled students and admins.

| Request                             | Body                                  | Success                                 | Errors                                                                                           |
| ----------------------------------- | ------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `POST …/progress`                   | `{done:true}`; `false` undoes it      | `{"ok":true}`                           | 400 if not a boolean                                                                             |
| `POST …/exercises/:id/attempt` quiz | `{answer:0}`                          | `{"passed":true}` or `{"passed":false}` | 400 `Оберіть відповідь` for `null`, a string or an index out of range                            |
| `POST …/exercises/:id/attempt` code | `{code,passed}`                       | `{"passed":<what you sent>}`            | 400 `Некоректний результат виконання`                                                            |
| `POST …/homework`                   | `{content}` (3–10 000 after trimming) | `{"ok":true}`                           | 400 `Додайте відповідь або посилання`, `Для цього розділу немає ДЗ`; 409 `Роботу вже зараховано` |

`{"passed":false}` after an earlier pass describes this attempt only: the player still returns `passed: 1`.

**Review**: `PATCH /api/courses/:courseId/reviews/:submissionId` (admin), `{status:"ACCEPTED"|"REVISION",feedback}`.
Revision without feedback: 400 `Поясніть, що потрібно доопрацювати`. Missing, or another course's: 404
`Роботу не знайдено`. No admin endpoint lists submissions: take the ID from the student's player response
(`submission.id`).

## Files

`/api/courses/:courseId/attachments[/:fileId]`

- `POST` (admin): multipart, field `file`, 1 byte to 5 MiB. Extensions: pdf, txt, md, csv, json, png, jpg, jpeg, zip.
  Only the name is checked, not the content (source). Returns `201 {"id"}`.
- Errors, all 400: `Оберіть файл` (no `file` field), `Файл має бути від 1 байта до 5 MB`,
  `Дозволено PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP`. A request more than 8 KiB over 5 MiB: 413 `Завеликий запит`.
- `GET` (enrolled, admin): `application/octet-stream`, `Content-Disposition: attachment; filename*=UTF-8''…`,
  `X-Content-Type-Options: nosniff`. Missing, or another course's: 404 `Файл не знайдено`.
- `DELETE` (admin): see [B1](known-issues.md#b1-deleting-a-missing-file-returns-200).
- No endpoint lists files: keep the ID from the upload.

## Field validation (400)

The first failing field gives the message.

| Field                               | Rule                                                         | Message                                              |
| ----------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------- |
| `email` (sign-up, sign-in)          | valid; spaces around it are rejected                         | `Вкажіть коректний email`                            |
| `password`                          | 8–128                                                        | under 8: `Пароль — щонайменше 8 символів`            |
| `name`                              | 2–80 after trimming                                          | under 2: `Вкажіть ім’я`                              |
| `title` (course, chapter, exercise) | 2–180 after trimming                                         | under 2: `Назва — щонайменше 2 символи`              |
| `video_url`                         | empty or http(s) without a user name or password, up to 2000 | `Потрібне HTTP або HTTPS посилання`                  |
| QUIZ `options`, `answer`            | 2–8 options, `answer` is a valid index                       | `Додайте 2–8 варіантів і правильний номер відповіді` |
| CODE `tests`                        | 1–30, up to 10 inputs each                                   | none: `Додайте хоча б один тест для solve(...args)`  |

Everything else (missing field, wrong type, too long, more than 8 options, invalid `email` in `students`) returns a
default **English** validator message; see [Q11](known-issues.md#q11-some-validation-messages-are-in-english).
