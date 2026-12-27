---
name: dojo-lms-business-context
description: Business and domain context for Dojo LMS Lite (http://127.0.0.1:3106, Next.js + SQLite, Ukrainian UI), the learning management system this repo tests. Use BEFORE planning, generating, reviewing or healing any test, test plan, test data, page object or API controller — whenever the user asks to "write/generate/add a test", "cover a scenario", "create a test plan", or asks how the app behaves (sign-up, sign-in, sessions, roles, courses, chapters, enrolment, quizzes, JavaScript exercises, homework review, completion, files, HTTP API, validation messages). Gives routes, roles, business rules, exact Ukrainian messages, seed data, API contracts and known quirks.
---

# Dojo LMS Lite — business context for test generation

This skill says **what the app is and how it behaves**, so tests check real rules with real data. How to write the code
is in `AGENTS.md` and the other skills.

Observed on **2026-12-23** in the running app, through the browser and the HTTP API. What the app's fixes changed up to
commit `4ec85ca` was observed again by **2026-12-26**. Facts marked _(source)_ were only read in the source. Before
relying on any fact here, run `git -C ../dojo.lms.lite diff --stat 4ec85ca -- src scripts/seed.ts`. No output means that the facts still hold;
otherwise re-check the values your test depends on.

## The application in one paragraph

Dojo LMS Lite is a small learning management system. An **admin** creates courses, chapters, quizzes, JavaScript
exercises and homework tasks, uploads files, manages participants and reviews homework. A **student** signs up, enrols
in any published course for free, reads chapters, solves exercises, submits homework and follows progress on the
dashboard. Everything is stored in SQLite. There is no e-mail, payment, password reset or profile page.

## Domain map (where to look)

| Area                                          | Route                                          | Details                                                      |
| --------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------ |
| Header, 404, forms in general                 | every page                                     | [flows.md](references/flows.md#on-every-page)                |
| Sign-up                                       | `/sign-up`                                     | [flows.md](references/flows.md#sign-up)                      |
| Sign-in, sign-out, session                    | `/sign-in`                                     | [flows.md](references/flows.md#sign-in-sign-out-and-session) |
| Catalog: search, category                     | `/courses` (`/` redirects here)                | [flows.md](references/flows.md#course-catalog)               |
| Course page, enrolment                        | `/courses/:courseId`                           | [flows.md](references/flows.md#course-page-and-enrolment)    |
| Dashboard, progress                           | `/dashboard`                                   | [flows.md](references/flows.md#dashboard-and-completion)     |
| Lesson: notes, video, files                   | `/learn/:courseId/:chapterId`                  | [flows.md](references/flows.md#lesson)                       |
| Quiz and JavaScript exercises                 | lesson, tab `Вправи`                           | [flows.md](references/flows.md#exercises)                    |
| Homework (student)                            | lesson, tab `ДЗ`                               | [flows.md](references/flows.md#homework)                     |
| Admin: course list, new course                | `/admin/courses` (`/admin` redirects here)     | [flows.md](references/flows.md#admin-courses)                |
| Admin: course, roster, files, homework review | `/admin/courses/:courseId`                     | [flows.md](references/flows.md#admin-one-course)             |
| Admin: chapter, exercise editor               | `/admin/courses/:courseId/chapters/:chapterId` | [flows.md](references/flows.md#admin-one-chapter)            |
| HTTP API                                      | `/api/...`                                     | [api.md](references/api.md)                                  |

## Roles and access

| Target                                 | Guest                           | Student, not enrolled             | Student, enrolled                 | Admin                             |
| -------------------------------------- | ------------------------------- | --------------------------------- | --------------------------------- | --------------------------------- |
| Catalog, published course page         | yes                             | yes                               | yes                               | yes                               |
| Public page of a **draft** course      | 404                             | 404                               | 404                               | **404 too**; use `/admin/courses` |
| `/dashboard`                           | redirect to `/sign-in`          | yes                               | yes                               | yes, lists only own enrolments    |
| Lesson and files of a published course | redirect to `/sign-in`; API 401 | redirect to `/courses`; API 403   | yes                               | yes, without enrolling            |
| Lesson in a draft course               | redirect to `/sign-in`; API 401 | 404                               | 404, not listed                   | yes (preview)                     |
| Draft chapter of a published course    | redirect to `/sign-in`; API 401 | redirect to `/courses`; API 403   | 404, not listed                   | yes (preview)                     |
| `/admin/...`                           | redirect to `/sign-in`; API 401 | redirect to `/dashboard`; API 403 | redirect to `/dashboard`; API 403 | yes                               |
| `/sign-in`, `/sign-up`                 | yes                             | redirect to `/dashboard`          | redirect to `/dashboard`          | redirect to `/dashboard`          |

- Sign-up always creates a `STUDENT`; a `role` sent in the body is ignored. No UI or API can create an admin.
- Only the admin's header has the link `Керування курсами` [Course management].
- An admin who isn't enrolled can also work through any lesson like a student, drafts included: reading, attempts and
  homework are saved for the admin's own account. The homework appears in `Домашні роботи` with the students' work. This
  doesn't enrol the admin: not in `Учасники`, not on their dashboard.

## Business rules you will test most often

- **Completion**: a chapter is complete when it is marked as read **and** all its exercises are passed **and** its
  homework (if it has any) is `ACCEPTED`. Percent = complete published chapters / published chapters, rounded, but at
  most 99% until all are complete (199 of 200 is 99%). A course without published chapters is at 0%. Only at 100% does
  the badge change from `У процесі` [In progress] to `Завершено` [Completed].
- **Progress can drop**: publishing another chapter or adding an exercise raises the bar, and undoing the read mark or
  returning accepted homework makes a complete chapter incomplete again. Changing an exercise resets every user's
  result for it. A save without changes should keep them, but resets them too
  ([bug B8](references/known-issues.md)).
- **A pass is permanent**: a wrong attempt after a right one keeps `✓ Виконано` [Done], but the wrong answer is what
  shows after a reload.
- **Homework**: `PENDING` → `REVISION` (comment required) → resubmitted → `PENDING` (old comment cleared) → `ACCEPTED`.
  The student can't change a pending or an accepted submission (409). The admin can review work in any status and
  change the decision or the comment later, for example return accepted work or accept returned work.
- **Blank homework is no homework**: homework of only whitespace is stored as `""`. The chapter has no `ДЗ` tab and
  doesn't need homework to be complete. Clearing the homework of a chapter keeps its submissions: the admin still sees
  and reviews them, and the student sees them again once the chapter has homework.
- **Enrolment**: students enrol themselves in published courses. The admin adds or removes registered users by e-mail,
  also in draft courses (the student sees the course only once it is published). Nobody can enrol themselves in a draft
  course, not even an admin (404). Enrolling twice is not an error. Admins
  can be participants too: they are listed and counted in `Учасники (N)` and see the course on their dashboard. Revoking
  removes both, but not their access.
- **Revoking access** closes lessons and files at once, but is not a ban: the student can enrol again and finds the old
  progress, attempts and homework kept. Until then, the homework stays in the admin's list and can be reviewed.
- **Drafts**: new courses and chapters are drafts unless `Опубліковано` [Published] is ticked. Unpublishing hides a
  course from enrolled students, including on their dashboard, but keeps enrolments, files and all student work:
  publishing again brings the course back with the same progress. A PATCH without `published` unpublishes.
- **JavaScript exercises** run in the browser, not on the server. The server trusts the `passed` flag it receives. The
  docs call this intentional: it is not a bug.
- **Deleting** a course removes its chapters, files and results. Deleting a chapter removes its exercises, read marks,
  results and sent homework, whatever its status; deleting an exercise removes only it and its results. Progress is then
  counted without them. Deleting a user removes their sessions, enrolments, progress, attempts and homework, and signs
  them out. Their e-mail is free again: signing up with it creates a new account with a new ID and none of the old data.
  Admins can't delete themselves (409).
- **Sessions** last 7 days from the sign-in (cookie `dojo_session`, HttpOnly, SameSite=Lax), survive a reload and aren't
  extended by activity. Signing out ends only the current session, not those in other browsers.

## Seed data (fresh at every start)

| Account | Name in the header | E-mail              | Password             | Fixture data          |
| ------- | ------------------ | ------------------- | -------------------- | --------------------- |
| Admin   | `Адміністратор`    | `admin@dojo.test`   | `Admin-demo-2026!`   | `seededUsers.admin`   |
| Student | `Студент`          | `student@dojo.test` | `Student-demo-2026!` | `seededUsers.student` |

Neither account is enrolled anywhere. One published course, ID `demo-playwright`, title `Перші кроки в автоматизації`,
category `Автоматизація`:

1. `Тестування та перша перевірка`: notes, homework, and two exercises
    - quiz `Що перевіряє assert?`: options `Відповідність результату очікуванню` (**correct**, index 0),
      `Швидкість написання коду`, `Колір редактора`
    - JavaScript `Сума двох чисел`: `solve(a, b)` returns the sum; 3 tests
2. `Підсумок курсу`: notes only

The course ID is fixed, but **chapter and exercise IDs are new at every start**. Read them from
`GET /api/courses/demo-playwright` or reach the lesson through the UI.

## Quirks that break naive tests

Full list and confirmed app bugs: [known-issues.md](references/known-issues.md). The most important ones:

1. **Every page has an extra `role="alert"`**: Next.js's route announcer, outside `main`. Look for error messages with
   `getByRole("main").getByRole("alert")`, never with `page.getByRole("alert")`.
2. **Two different 429s**: more than 2 passwords checked at the same moment, or more than 20 sign-in/sign-up requests
   for one e-mail in 15 minutes. **Successful sign-ins count too**, so don't sign in a seeded account in every test:
   use the cached session (`signedInAs`).
3. **`Увійти` and `Зареєструватися` appear twice**: as a header link and as the form's button. Scope to `main` or use
   the role.
4. **`Збережено` [Saved] is not always shown**: not after an upload, enrolment or delete. After a reorder it appears in
   the moved item's row, but only if the clicked button is still there, and is then part of the row's text. Wait for the
   changed content instead.
5. **`Завершено` appears twice in a dashboard card**: in the badge and in `Завершено розділів: X / Y`. Match the badge by
   its exact text.
6. **Other open pages don't update**: after a review, the student sees the new status only after a reload.
7. **An infinite loop takes 5 seconds to stop**, as long as Playwright's default `expect` timeout. Give that check
   `{ timeout: 10_000 }`.

## Test data guidance

- Change state only with your own data: a new student (`signedInStudent`) and a course created through the admin API.
  The demo course is read-only, but a new student may enrol in it and solve it.
- Tests run in parallel against one database. Use unique course titles, and find your own card or row by title. Never
  assert the number of courses or their order in the catalog.
- A new category also appears in every test's category filter. Use a unique one, or none.
- To test empty states, use a new student (dashboard), a query nobody else uses (catalog) or a new course (chapters,
  files, homework, roster).
- For completion tests, build the smallest course that has the condition you need: one published chapter with one quiz
  goes from 0% to 100%.

## How to use this skill

1. Find the area in the domain map and read its section in `flows.md` or `api.md`.
2. Take messages, names and data from there. Copy them, don't retype them: `Ім’я` has a typographic apostrophe, and
   messages use `—`, `–` and `…`.
3. Check [known-issues.md](references/known-issues.md) for the area.
4. If a value is missing here or may be out of date, check the docs, the source and the browser, in the order given in
   `AGENTS.md`.
5. If you find new behaviour or a wrong fact, report it; don't edit this skill without the user's approval. With it,
   update the observation date too.
