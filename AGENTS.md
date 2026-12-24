# AGENTS.md

Guidance for AI coding agents (Claude Code and others) working in this repository.

## What this is

Playwright + TypeScript end-to-end and API tests for **Dojo LMS Lite**: a small learning management system with a
Ukrainian UI (courses, chapters, quizzes, JavaScript exercises, homework review; roles admin and student). The app
lives in the sibling repository `../dojo.lms.lite`. Playwright's `webServer` runs the app's **last build**
(`scripts/e2e-server.mjs`) at `http://127.0.0.1:3106` with a fresh temporary SQLite database, seeded with an admin, a
student and a demo course, and stops it after the run. After the app changes, rebuild it (`npm run app:build`) or the
tests check the old build.

## Sources of truth

- `../dojo.lms.lite` is **read-only** for agents: never modify it. Only `npm run app:build` may write there.
- Docs (`docs/documentation/lms.md`: behaviour and HTTP API; `exercises.md`; `docs/testing/capstone.md`) say how the
  app **should** behave.
- Source (`src/`, `scripts/seed.ts`) says what it actually does: routes, roles, validation, exact messages, seed data.
- The browser (`playwright-cli`) shows what actually renders. Check every value there before asserting it.
- When docs and app disagree, it's a possible app bug: report it, and never write a test to match the code. Only the
  user confirms bugs. For a confirmed one, test the documented behaviour with `test.fail()` and a comment naming the
  item. Confirmed means it's in `known-issues.md`, or it's a `**Possible bug:**` in a plan the user asked to generate.
  Otherwise leave the failing test as it is.
- Never change facts in `dojo-lms-business-context` without the user's approval: report the file, the section and what
  you observed.
- Never read the app's own tests (`tests/` and `src/**/*.test.ts` in `../dojo.lms.lite`), so these tests stay
  independent.

## Commands

```bash
npm ci && npx playwright install chromium     # setup; also `npm ci` in ../dojo.lms.lite and `cp .env.example .env`
npm install -g @playwright/cli@latest          # setup for agents: the playwright-cli command
npm run app:build                              # rebuild the app under test
npm run test:fresh                             # rebuild the app, then run all tests
PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=chromium                  # all tests (use this form from agents)
PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=chromium <spec file>      # one file
PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=chromium -g "E2E-0201"    # one test by ID
PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=chromium --grep @sign-in  # by tag
PLAYWRIGHT_HTML_OPEN=never FAIL_ON_CONSOLE_ERRORS=true npx playwright test --project=chromium  # fail on unignored console errors
npm run check                                  # lint + format check + type check, the same as CI
```

- Run these commands in Bash: `VAR=value command` doesn't work in PowerShell. Agents use `app:build` and then the
  `PLAYWRIGHT_HTML_OPEN=never` form instead of `test:fresh`, which can open the HTML report and wait.
- Always pass `--project=chromium`. It's the only project today, and the flag keeps commands correct if more are added.
- `workers: 2` is deliberate: the app checks at most 2 passwords at once and answers 429 to the rest. Don't raise it.
- CI (`.github/workflows/playwright.yml`) is manual (`workflow_dispatch`). It checks out both repos side by side, builds
  the app, runs `npm run check` and `npm test`.

## Running the app while exploring

The planner, the generator and page-object work need a running app for `playwright-cli`:

1. Check that port 3106 is free. If it's in use, someone else started that process: don't kill it, stop and report it.
2. Check for an old build: `find ../dojo.lms.lite/src -type f -newer ../dojo.lms.lite/.next/BUILD_ID`. If it lists any
   files, run `npm run app:build` once and say so in your reply.
3. Start it in the background with `npm run app:serve`: the same server, port and seed as the tests. Open full URLs
   (`http://127.0.0.1:3106/...`).
4. **Before any `playwright test` run, stop the server you started** by killing the process listening on port 3106. The
   wrapper then deletes its temporary database and exits. Then check that the port is free.
    - Windows (from Bash):
      `powershell.exe -NoProfile -Command "Stop-Process -Id (Get-NetTCPConnection -LocalPort 3106 -State Listen).OwningProcess -Force"`
    - Linux/macOS: `kill $(lsof -ti tcp:3106 -sTCP:LISTEN)`
    - Fallback: kill the wrapper's process tree (`taskkill /pid <pid> /T /F`). Its folder is deleted at the next start.
5. Only one agent uses the server at a time, never while tests are running. `reuseExistingServer` stays `false`, so a
   forgotten server makes test runs fail loudly instead of being reused.
6. Every start has a fresh database: after a restart, sign in again and rebuild the state you need.

## Architecture

ESM project. `tsconfig.json` uses `moduleResolution: "bundler"`: imports have no file endings, folders are imported
through their `index.ts`, and these aliases exist: `@pages`, `@components`, `@api`, `@fixtures`, `@data`, `@utils`,
`@config` (`@modals` once that layer exists).

- **`app/ui/pages/`** (`@pages`): page objects. Each page is a folder `<Name>Page/` with `<Name>Page.ts` (extends
  `BasePage`, sets a path-only `url`, holds actions and a public `readonly locators`), `<Name>PageLocators.ts` (extends
  `BasePageLocators`; `readonly` `Locator` field initializers only) and `index.ts`. `BasePage.ts` (owns `header`,
  `abstract url`, shared `open()`) and `BasePageLocators.ts` are single files at the layer root. Pages with IDs in the
  route add methods such as `openById(id)`.
- **`app/ui/components/`** (`@components`): reusable blocks, no suffix (`Header`, `CourseCard`), same folder layout.
  `BaseComponent` receives a `root` locator, and every component locator is built from `root`
  (`BaseComponentLocators`). A single block picks its own root; a repeated block gets one instance's root from a page
  method (`dashboardPage.courseCard(title)`). Extract a component when a block appears on 2+ pages or repeats within
  one. Components are reached through pages (`signInPage.header.locators.signInLink`), never through fixtures.
- **`app/ui/modals/`** (`@modals`): created with the app's first real dialog. The native `window.confirm` before
  deletes is handled inside the action with `page.once("dialog", ...)`.
- Dependencies go pages → modals → components, never upward. Inside `app/ui`, import other layers through their barrel
  and same-folder files directly.
- Tests, fixtures and `app/utils/` use the aliases. `app/api/` and `app/ui/` import other layers by relative path.
- **`app/api/`** (`@api`): controllers over `APIRequestContext` for the app's JSON API
  (`Content-Type: application/json`, `Origin: <BASE_URL>`, session cookie `dojo_session`). For each endpoint there are
  two methods:
    - a typed one that checks the expected status and returns typed data (`createCourse(data): Promise<string>`, the new
      ID), for setup;
    - `<name>Request(...)`, which returns the raw `APIResponse` and lets you override headers or body, for API tests.

    Endpoints and headers live only in controllers. There is one controller per resource, extending `BaseController`, with
    its types in `<Name>Controller.types.ts`. Tests get controllers from the fixtures in `api.ts`, never with `new`.

- **`app/config/`** (`@config`): `env`, the validated environment variables (`BASE_URL`, `ADMIN_*`, `STUDENT_*`,
  `FAIL_ON_CONSOLE_ERRORS`), defined in `env.ts`. `.env.example` lists every variable.
- **`app/utils/`** (`@utils`): generic helpers without test data (session caching, console filtering). Created with
  its first helper.
- **`tests/fixtures/`** (`@fixtures`): one file per concern, merged with `mergeTests` in `index.ts`:
    - `pages.ts`: one fixture per page object, named `xPage`. **Every new page object must be registered here.**
      `createPageObjects(page)` is the only place that constructs them. `openNewTab()` opens a second tab with its own
      page objects.
    - `auth.ts`: the option `signedInAs` starts the browser signed in as a seeded account (API sign-in, session cached in
      `.auth/<email>.json` and checked before use). `unregisteredStudent`, `registeredStudent` and `signedInStudent`
      provide new students. `openBrowserAs(user)` opens a separate browser context for a second user.
    - `api.ts`: all API controllers, per user: `adminApi`, `studentApi` (the test's new student), `guestApi`, and
      `openApiAs(user)` for anyone else (`adminApi.courses.createCourse(data)`). **Every new controller must be
      registered here**, in `createControllers`.
    - `cleanup.ts`: after each test, deletes the users and courses registered with `cleanup.addUser(id)` and
      `cleanup.addCourse(id)` through the admin API, newest first. Every delete is checked; 404 counts as deleted.
    - `console.ts`: the automatic `consoleErrors` fixture reports console errors and page errors.
      `FAIL_ON_CONSOLE_ERRORS=true` or `test.use({ failOnConsoleErrors: true })` makes them fail the test. Ignore
      expected errors per spec with `ignoredConsoleErrors`, or globally in `knownConsoleErrors.ts` with a `reason`.
- **`tests/data/`** (`@data`): only data used by several areas or by API specs. `users.ts` has
  `seededUsers.admin`/`.student` (from env) and `createStudentCredentials()`. `messages.ts` has the Ukrainian
  messages that specs check. Data used by one area stays next to its specs as `<area>.data.ts`. Move it to
  `tests/data/` once a second area or an API spec needs it. Never import from another area's folder.
- **`tests/e2e/<area>/`** holds UI specs; **`tests/api/<area>/`** holds API specs.

## Writing tests

- Import `test`/`expect` from `@fixtures`, never from `@playwright/test`. Never write `new XPage(page)`.
- Use one spec file per plan group (scenarios that share a start route and sign-in state): a `describe` named after
  the group, `test.use(...)` at the top, data-driven loops inside.
- Titles look like `[E2E-0201] Scenario name` (API specs: `[API-0201] ...`). IDs are unique across the repo, in blocks
  of 100 per area: sign-up 01xx, sign-in 02xx, sign-out 03xx, session 04xx, courses 05xx, enrolment 06xx. A new area
  takes the next block that isn't in this list, `tests/` or `specs/`; the generator adds it here. IDs in the skills' and
  agents' examples are only illustrations. Never renumber. In data-driven tests, each row carries its own `testId`.
- Put tags in the details argument: `{ tag: ["@e2e", "@sign-in"] }` (`@api` instead of `@e2e` for API specs), in
  kebab case. Add `@smoke`/`@regression` only when justified.
- Wrap each logical step in `test.step("...")`, using the plan's wording.
- **Checks live in specs**: `await expect(signInPage.locators.errorMessage).toHaveText(messages.invalidCredentials)`.
  Page objects hold locators and actions only, with no `expect*` methods. One exception: an action may check what it
  needs to be reliable, such as waiting for a request and checking its status.
- Signed-in state: `test.use({ signedInAs: seededUsers.admin })` for seeded accounts, the `signedInStudent` fixture for
  a new student. Tests that change student state (enrolment, progress, homework) use a new student. Never change or
  delete seeded accounts or the seeded demo course; create your own.
- Register data created through the UI for cleanup right after it's created (the page object returns its ID): `signUp`
  must succeed and returns the ID, `attemptSignUp` only submits, for input that the app rejects.
- Never sign out of a seeded account's cached session (`signedInAs`, `openBrowserAs`): parallel tests share it. Use
  `signedInStudent`, or sign in through the UI.
- No `waitForTimeout`, no `networkidle` (ESLint reports both as errors).

## Locators

The app has no `data-test` attributes, but its markup is accessible. Use, in this order:

1. `getByRole`, with the exact Ukrainian accessible name (`level` for headings, `exact` when names overlap)
2. `getByText`, for non-interactive content (for form fields, `getByLabel` comes first)
3. `getByLabel`
4. `getByPlaceholder`
5. `getByAltText`
6. `getByTitle`
7. `getByTestId` (unused until the app adds `data-testid`)
8. CSS, with a one-line comment explaining why

- Scope to a landmark or the component's root instead of using `nth()`. Use regular expressions for dynamic text.
- Copy accessible names and messages exactly from the source or `playwright-cli generate-locator`; never retype them
  (some contain typographic characters such as `’`).
- Each locators class starts with:
  `// The app has no data-test attributes: locators use roles and Ukrainian accessible names.`

## Language

English for docs, plans, test titles, steps, tags and identifiers. App text is quoted exactly in Ukrainian, with an
English translation in brackets where it helps.

## Claude tooling in `.claude/`

- Skills: `dojo-lms-business-context` (domain facts, rules, messages and quirks; read it before planning, generating
  or healing tests), `page-object-creator`, `playwright-fixtures`, `api-controller-creator`, `playwright-network`,
  `playwright-refactoring`, `playwright-cli` (vendor CLI reference).
- Agents: `playwright-test-planner` (writes `specs/<feature>.plan.md`), `playwright-test-generator` (turns a plan into
  specs and page-object changes), `playwright-test-healer` (runs tests with `--project=chromium` and debugs with
  `--debug=cli` + `playwright-cli attach`).
- There's no seed test: plans state each group's start route and sign-in state in a `**Start:**` line. In
  `playwright-cli`'s `references/test-generation.md`, ignore the seed flow, its plan format, "one test per file",
  `test.fixme`, and changing the plan to match the app's behaviour.

## Current state (migration checklist; delete this section when it's empty)

Where existing code differs from the rules above, follow the rules; don't copy the old pattern.

- [ ] `tsconfig.json`: `module: "Preserve"`, `moduleResolution: "bundler"`, aliases; `app/config/index.ts`; remove `.js`
      import endings.
- [ ] Pages: `BasePage.ts`/`BasePageLocators.ts` at the layer root, `url` + `open()`, plural `…Locators`, barrels;
      remove `getUrl`/`getCurrentPage`; remove the sign-in locators copied into `CoursesPageLocator` and `loginButton`
      from `DashboardPageLocator`.
- [ ] Components: `Header/` without suffix, root in `BaseComponent`, header owned by `BasePage`, `headerComponent`
      fixture removed; a `CourseCard` component replaces the `course…(title)` methods in `DashboardPageLocator` (match
      the title with `exact: true`; the current code doesn't).
- [ ] Fixtures: split `tests/fixtures/fixtures.ts` into `pages.ts`, `auth.ts`, `api.ts`, `cleanup.ts`, `console.ts`
      and `index.ts`; rename `unregisteredUser`/`registeredUser`/`signedInUser`; multi-tab tests without
      `new XPage(page)`. The target code is in the `playwright-fixtures` skill (`references/fixtures-example.md`; `api.ts`
      is in the `api-controller-creator` example).
- [ ] CI: add `STUDENT_EMAIL` and `STUDENT_PASSWORD` to the test step in `.github/workflows/playwright.yml`. Otherwise
      CI fails as soon as `env.ts` requires them.
- [ ] API: `BaseController`, `UserController` and `CourseController` with typed and `…Request` methods, types files,
      `app/api/index.ts`. The target code is in the `api-controller-creator` skill (`references/ExampleController.md`).
- [ ] Data: `tests/data/` (`users.ts`, `courses.ts`, `messages.ts`), area `*.data.ts`; `STUDENT_EMAIL`,
      `STUDENT_PASSWORD` and `FAIL_ON_CONSOLE_ERRORS` in `env.ts` and `.env.example`; remove the root `utils/` folder.
- [ ] Specs: split per plan group; IDs, tags, `test.step`; inline Ukrainian messages moved to data; imports from
      `@fixtures`.
- [ ] `.gitignore`: add `.auth/`.
- [ ] README: remove the false claim that tests run in "Chromium, Firefox and WebKit"; list all skills and agents, not
      only `playwright-cli`.
- [ ] Skill examples: cut each one down to a short template per pattern, and link to the real files for shared code (base
      classes, fixtures, helpers). If a template and the real code differ, the real code wins.
- [ ] Empty spec files: `tests/e2e/courses/courses.spec.ts`, `tests/e2e/dashboard/dashboard.spec.ts`.
