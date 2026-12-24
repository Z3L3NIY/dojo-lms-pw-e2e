---
name: dojo-lms-business-context
description: Business and domain context for Dojo LMS Lite (http://127.0.0.1:3106, Next.js + SQLite, Ukrainian UI), the learning management system this repo tests. Use BEFORE planning, generating, reviewing or healing any test, test plan, test data, page object or API controller — whenever the user asks to "write/generate/add a test", "cover a scenario", "create a test plan", or asks how the app behaves (sign-up, sign-in, sessions, roles, courses, chapters, enrolment, quizzes, JavaScript exercises, homework review, completion, files, HTTP API, validation messages). Gives routes, roles, business rules, exact Ukrainian messages, seed data, API contracts and known quirks, and points to the skills that do the implementation.
---

# Dojo LMS Lite — business context for test generation

This skill says **what the app is and how it behaves**, so tests check real rules with real data. How to write the code
is in `AGENTS.md` and the skills listed in [Which skill to use next](#which-skill-to-use-next).

Observed on **2026-12-23** in the running app, through the browser and the HTTP API. Facts marked _(source)_ were only
read in the source. Before relying on any fact here, run
`git -C ../dojo.lms.lite diff --stat 24c7785 HEAD -- src scripts/seed.ts`. No output means that the facts still hold;
otherwise re-check the values your test depends on.

## The application in one paragraph

Dojo LMS Lite is a small learning management system. An **admin** creates courses, chapters, quizzes, JavaScript
exercises and homework tasks, uploads files, manages participants and reviews homework. A **student** signs up, enrols
in any published course for free, reads chapters, solves exercises, submits homework and follows progress on the
dashboard. Everything is stored in SQLite. There is no e-mail, payment, password reset or profile page.

## Domain map (where to look)

| Area                                          | Route                                          | Page object (fixture)             | Details                                                      |
| --------------------------------------------- | ---------------------------------------------- | --------------------------------- | ------------------------------------------------------------ |
| Header, 404, forms in general                 | every page                                     | `Header` component                | [flows.md](references/flows.md#on-every-page)                |
| Sign-up                                       | `/sign-up`                                     | `SignUpPage` (`signUpPage`)       | [flows.md](references/flows.md#sign-up)                      |
| Sign-in, sign-out, session                    | `/sign-in`                                     | `SignInPage` (`signInPage`)       | [flows.md](references/flows.md#sign-in-sign-out-and-session) |
| Catalog: search, category                     | `/courses` (`/` redirects here)                | `CoursesPage` (`coursesPage`)     | [flows.md](references/flows.md#course-catalog)               |
| Course page, enrolment                        | `/courses/:courseId`                           | none yet                          | [flows.md](references/flows.md#course-page-and-enrolment)    |
| Dashboard, progress                           | `/dashboard`                                   | `DashboardPage` (`dashboardPage`) | [flows.md](references/flows.md#dashboard-and-completion)     |
| Lesson: notes, video, files                   | `/learn/:courseId/:chapterId`                  | none yet                          | [flows.md](references/flows.md#lesson)                       |
| Quiz and JavaScript exercises                 | lesson, tab `Вправи`                           | none yet                          | [flows.md](references/flows.md#exercises)                    |
| Homework (student)                            | lesson, tab `ДЗ`                               | none yet                          | [flows.md](references/flows.md#homework)                     |
| Admin: course list, new course                | `/admin/courses` (`/admin` redirects here)     | none yet                          | [flows.md](references/flows.md#admin-courses)                |
| Admin: course, roster, files, homework review | `/admin/courses/:courseId`                     | none yet                          | [flows.md](references/flows.md#admin-one-course)             |
| Admin: chapter, exercise editor               | `/admin/courses/:courseId/chapters/:chapterId` | none yet                          | [flows.md](references/flows.md#admin-one-chapter)            |
| HTTP API                                      | `/api/...`                                     | controllers in `app/api/`         | [api.md](references/api.md)                                  |

Check `app/ui/pages/` and `tests/fixtures/` for the current list: page objects may have been added since.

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

## Business rules you will test most often

- **Completion**: a chapter is complete when it is marked as read **and** all its exercises are passed **and** its
  homework (if it has any) is `ACCEPTED`. Percent = complete published chapters / published chapters, rounded. A course
  without published chapters is at 0%. At 100% the badge changes from `У процесі` [In progress] to `Завершено`
  [Completed].
- **Progress can drop**: publishing another chapter or adding an exercise raises the bar. Saving an exercise resets every
  student's result for it, even when nothing was changed.
- **A pass is permanent**: a wrong attempt after a right one keeps `✓ Виконано` [Done], but the wrong answer is what
  shows after a reload.
- **Homework**: `PENDING` → `REVISION` (comment required) → resubmitted → `PENDING` (old comment cleared) → `ACCEPTED`.
  The student can overwrite a pending submission, but not an accepted one (409). The admin can return an accepted one
  for revision.
- **Enrolment**: students enrol themselves in published courses. The admin adds or removes registered users by e-mail,
  also in draft courses (the student sees the course only once it is published). Enrolling twice is not an error.
- **Revoking access** closes lessons and files at once, but is not a ban: the student can enrol again and finds the old
  progress, attempts and homework kept.
- **Drafts**: new courses and chapters are drafts unless `Опубліковано` [Published] is ticked. Unpublishing hides a
  course from enrolled students, including on their dashboard.
- **JavaScript exercises** run in the browser, not on the server. The server trusts the `passed` flag it receives. The
  docs call this intentional: it is not a bug.
- **Deleting** a course removes its chapters, files and results. Deleting a user removes their sessions, enrolments,
  progress and homework, and signs them out. Admins can't delete themselves (409).
- **Sessions** last 7 days (cookie `dojo_session`, HttpOnly, SameSite=Lax) and survive a reload.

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

Full list and possible app bugs: [known-issues.md](references/known-issues.md). The most important ones:

1. **Every page has an extra `role="alert"`**: Next.js's route announcer, outside `main`. Look for error messages with
   `getByRole("main").getByRole("alert")`, never with `page.getByRole("alert")`.
2. **Two different 429s**: more than 2 passwords checked at the same moment, or more than 20 sign-in/sign-up requests
   for one e-mail in 15 minutes. **Successful sign-ins count too**, so don't sign in a seeded account in every test:
   use the cached session (`signedInAs`).
3. **`Увійти` and `Зареєструватися` appear twice**: as a header link and as the form's button. Scope to `main` or use
   the role.
4. **`Збережено` [Saved] is not always shown**: not after an upload, reorder, enrolment or delete. Wait for the changed
   content instead.
5. **Catalog search is case-sensitive for Cyrillic**: `Перші` finds the demo course, `перші` doesn't.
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

## Which skill to use next

| You need to…                                                     | Use                                                                                       |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Check live behaviour, get locators                               | `playwright-cli` skill (named session, close it after); start the app as `AGENTS.md` says |
| Create or extend a page object or component                      | `page-object-creator` skill                                                               |
| Choose, scope or fix a locator                                   | `playwright-locators` skill                                                               |
| Register a page object, add setup, cleanup or test users         | `playwright-fixtures` skill                                                               |
| Create data over HTTP or write API tests                         | `api-controller-creator` skill, with [api.md](references/api.md)                          |
| Wait for a request, or get the ID of something created in the UI | `playwright-network` skill                                                                |
| Write a plan, generate tests from it, fix a failing test         | `playwright-test-planner`, `playwright-test-generator`, `playwright-test-healer` agents   |

## How to use this skill

1. Find the area in the domain map and read its section in `flows.md` or `api.md`.
2. Take messages, names and data from there. Copy them, don't retype them: `Ім’я` has a typographic apostrophe, and
   messages use `—`, `–` and `…`.
3. Check [known-issues.md](references/known-issues.md) for the area.
4. If a value is missing here or may be out of date, check the docs, the source and the browser, in the order given in
   `AGENTS.md`.
5. If you find new behaviour or a wrong fact, report it; don't edit this skill without the user's approval. With it,
   update the observation date too.
