---
name: playwright-fixtures
description: Create, extend and use the Playwright fixtures of this repo (tests/fixtures/). Use when a new Page Object is created (it MUST be registered in tests/fixtures/pages.ts), when a test needs a signed-in user, a new student, a second tab or a second user, when a test needs to call the API as the admin, a student or a guest, when users or courses created by a test must be deleted afterwards, when a test provokes console errors, when setup or teardown is shared by several tests, or when a test builds page objects by hand with `new XPage(page)`.
---

# Playwright fixtures

Fixtures give each test what it needs and clean up after it. They replace `beforeEach`/`afterEach` and
`new XPage(page)` in tests. If you're unsure about an API (scope, `option`, `mergeTests`, teardown order), check
https://playwright.dev/docs/test-fixtures; don't guess.

`references/fixtures-example.md` holds short templates for the common changes. The complete code is in the files below.

## Files

| File          | Provides                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pages.ts`    | one fixture per page object, `openNewTab`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `auth.ts`     | option `signedInAs`; `unregisteredStudent`, `registeredStudent`, `signedInStudent`; `openBrowserAs`                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `api.ts`      | all API controllers per user: `adminApi`, `studentApi`, `guestApi`, `openApiAs(user)`; `signUpAnotherStudent()`: a second new student with `api`, deleted after the test                                                                                                                                                                                                                                                                                                                                                                                                        |
| `cleanup.ts`  | `cleanup.addUser(id)`, `cleanup.addUserFrom(response)`, `cleanup.addCourse(id)`, `cleanup.addCourseFrom(response)`                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `lessons.ts`  | published courses: `createCourse(...chapters)`, `createEnrolledCourse(...chapters)`; with one chapter and the enrolled student: `createEnrolledLesson(...exercises)`, `createEnrolledFileLesson(...files)`, `createEnrolledHomeworkLesson(homework?)`, `createSubmittedLesson(answer)`, `createRevokedSubmittedLesson(answer)` (then the access is revoked); with the file `notes.txt` and submitted homework: `createCourseWithWork(answer, ...chapters)`; drafts: `createCourseWithDraftTwin()` (a published course and a draft one), `setCoursePublished(course, published)` |
| `progress.ts` | the new student's work: `markAsRead(...chapters)`, `doChapterWork(chapter, work, otherStudentApi?)` (read, attempts, homework and its review; with `otherStudentApi`, another student does the work)                                                                                                                                                                                                                                                                                                                                                                            |
| `console.ts`  | `consoleErrors`; options `failOnConsoleErrors`, `ignoredConsoleErrors`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `network.ts`  | `apiRequests`: the API requests the test's page has sent; `holdResponses(pathname)`: holds back the answers for a path or a pattern; `abortRequests(method, pathname)`: gives requests no response until `restore()`; `stubVideoHost(tab?)`: answers requests to `video.example.test` from the test's page or the given tab, so that no video is loaded                                                                                                                                                                                                                         |
| `index.ts`    | `mergeTests(...)` of the files above, and `expect`. Tests import `test` and `expect` from here, by `@fixtures`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

Helpers without fixtures live in `app/utils/` (`@utils`): `getSession`, `knownConsoleErrors`, `matchesRule`,
`collectStatuses`, `setCookieHeaders`, `cookieAttributes`.

## Which user does the test need?

| The test needs                              | Use                                                        |
| ------------------------------------------- | ---------------------------------------------------------- |
| a guest                                     | nothing                                                    |
| the admin, or a student who changes nothing | `test.use({ signedInAs: seededUsers.admin })` (`.student`) |
| a student who enrols, solves or submits     | `signedInStudent`                                          |
| an account that exists, but isn't signed in | `registeredStudent`                                        |
| credentials nobody has registered           | `unregisteredStudent`                                      |
| two users in two browsers                   | one of the above, plus `openBrowserAs(user)`               |

- **`signedInAs`** takes the session from `.auth/<email>.json`. Before every test it's checked with `GET /dashboard`
  (200 = valid, 307 = not) and renewed through the API if needed. Each run has a new database, so the first test of a
  run always signs in again. Signing in again doesn't end earlier sessions, so two workers may renew one at once.
- **Never sign out of a seeded account's cached session** (`signedInAs`, or `openBrowserAs` with a seeded account).
  Signing out ends the session on the server, and a parallel test may be using it. Tests that sign out use
  `signedInStudent`, or sign in through the UI, which creates a session of its own.
- **`signedInAs` with `signedInStudent` throws an error**: a browser holds one session. `signedInAs` with
  `registeredStudent` is fine, for example when the admin adds a new student to a course.
- Student fixtures build on each other and return the same person: a test that uses `registeredStudent` and
  `unregisteredStudent` gets one student, not two.

## Second tab, second user

```typescript
const newTab = await openNewTab(); // same session
await newTab.dashboardPage.open();
await expect(newTab.page).toHaveURL("/dashboard");

const admin = await openBrowserAs(seededUsers.admin); // separate session
await admin.coursesPage.open();
```

Both return `page` and all page objects. `openBrowserAs` takes a seeded account or a `registeredStudent`, and closes its
browser context after the test. If the second user only prepares data, use `adminApi`, `openApiAs(user)` or `signUpAnotherStudent()`
instead of a second browser.

## Cleanup

- `registeredStudent` and `signedInStudent` are deleted automatically. Register everything else the test creates:

    ```typescript
    const userId = await signUpPage.signUp(unregisteredStudent);
    cleanup.addUser(userId); // right after creation, before any check that can fail
    ```

- `cleanup.addUserFrom(response)` registers and returns the user in the response of `signUpRequest`. Call it before any
  check. If the app created no user, it does nothing, and so does `addUser(undefined)`: tests need no `if`.
- How a page object returns the ID, and what to use for input that the app rejects: `page-object-creator` skill
  ("Classes").
- Deletion runs after the test, even a failed one, newest first, with its own admin session. 200 and 404 are fine (404:
  the test deleted it itself). Anything else fails the test, after all other items have been tried.
- Deleting a course deletes its chapters, exercises, files and results; deleting a user deletes their enrolments,
  progress and homework. Don't register those separately.
- For a new kind of data, add a method to `cleanup.ts`; don't write another cleanup fixture.

## Console errors

Every browser test records console errors and uncaught page errors, also in extra tabs and browsers. They appear in the
report as an annotation and `console-errors.txt`. With `FAIL_ON_CONSOLE_ERRORS=true` or
`test.use({ failOnConsoleErrors: true })` they fail the test.

Chromium logs every 4xx response as an error, so tests of rejected input declare the one they expect:

```typescript
test.use({
    ignoredConsoleErrors: [
        [
            {
                message: "status of 401",
                url: "/api/auth/sign-in",
                reason: "Wrong credentials are rejected with 401",
            },
        ],
        { scope: "test" },
    ],
});
```

- **Always write the outer `[…, { scope: "test" }]`.** Without it, Playwright reads a list of two rules as
  `[value, options]`, and the test breaks.
- Keep rules narrow: status, URL and reason, in the `describe` that causes the error. Never ignore all 4xx.
- `knownConsoleErrors.ts` is only for errors that can appear in any test and aren't app bugs. It starts empty.

## MANDATORY: register every new page object

A page object isn't finished until it's in `tests/fixtures/pages.ts`, in the same change. Components and modals are
**not** registered: tests reach them through their page (`dashboardPage.header`).

1. Export the page from `app/ui/pages/index.ts` and import it from `@pages`.
2. Add it to `createPageObjects`: `lessonPage: new LessonPage(page),`. That's the only place with `new XPage(page)`; the
   types and `openNewTab`/`openBrowserAs` pick it up from there.
3. Add its fixture:

    ```typescript
    lessonPage: async ({ pageObjects }, use) => {
        await use(pageObjects.lessonPage);
    },
    ```

The fixture is named after the class, with a lower-case first letter. Append at the end, in the same order in both
places. **The type check doesn't notice a missing step 3**; the test then fails with
`Test has unknown parameter "lessonPage"`.

## Writing a new fixture

Shape: `name: async ({ dependencies }, use) => { /* setup */ await use(value); /* teardown */ }`

- First check that no existing fixture does it. A value used by one spec doesn't need a fixture.
- **Teardown** after `use` runs even if the test failed, but not if the setup threw. Close what the setup opened in
  `try { … } finally { … }`.
- **Dependencies** come from destructuring. Never call one fixture from another by hand. Only fixtures that a test uses
  are run.
- **Extending:** if a fixture uses another file's fixtures, extend that file's `test`, as `auth.ts` does. Otherwise
  extend Playwright's `test`. Add a new file to `mergeTests` in `index.ts` and keep the existing entries.
- **Options** (`[default, { option: true }]`) are for values that specs change with `test.use`.
- **`auto: true`** runs for every test, and starts a browser for API specs if it depends on `page` or `context`. Avoid
  it: `console.ts` overrides `context` instead, so it runs only in browser tests.
- **Scope** is `test` by default. Use `worker` only for expensive things that tests don't change; a worker fixture can't
  use `page` or `context`.
- **API calls:** tests use the fixtures of `api.ts`; how to add a controller to them is in the `api-controller-creator`
  skill. In a fixture of your own, `context.request` shares the browser's session. `request.newContext()` has its
  own; dispose of it in `finally`. Endpoints and headers live only in controllers.
- Type every fixture, with a short comment on what it gives the test.
- No test checks inside fixtures. Setup may check what it needs to be reliable, such as a status.
- No passwords or e-mails in the code: seeded accounts come from `seededUsers` (`@data`).

## Workflow

1. Read `tests/fixtures/` and the matching section of `references/fixtures-example.md`.
2. Make the change.
3. Stop the app if it's running, then run `npm run check` and the specs that use the fixture
   (`PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=chromium <spec file>`). If you didn't run any, say so.
4. Change existing tests and config only if that's part of the task.
