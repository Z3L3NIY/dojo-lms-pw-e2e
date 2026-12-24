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
- `docs/network/` in the app repo is a recording of one student's journey. Like the browser, it shows what the app did,
  not what is right.
- Source (`src/`, `scripts/seed.ts`) says what it actually does: routes, roles, validation, exact messages, seed data.
- The browser (`playwright-cli`) shows what actually renders. Check every value there before asserting it.
- When docs and app disagree, it's a possible app bug: report it, and never write a test to match the code. Only the
  user confirms bugs. For a confirmed one, test the documented behaviour with `test.fail()` and a comment naming the
  item. Confirmed means it's a B item in `known-issues.md`, or it's a `**Possible bug:**` in a plan the user asked to generate.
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
- Commit only when asked, with Conventional Commits messages (`feat:`, `docs:`, `refactor:`).
- CI (`.github/workflows/playwright.yml`) is manual (`workflow_dispatch`). It checks out both repos side by side, builds
  the app, runs `npm run check` and `npm test`.

## Running the app while exploring

The planner, the generator and page-object work need a running app for `playwright-cli`:

1. Check that port 3106 is free: `curl -s -o /dev/null -m 3 http://127.0.0.1:3106/; echo $?` prints `7`. If it's in
   use, someone else started that process: don't kill it, stop and report it.
2. Check for an old build: `find ../dojo.lms.lite/src -type f -newer ../dojo.lms.lite/.next/BUILD_ID`. If it lists any
   files, or `BUILD_ID` doesn't exist, run `npm run app:build` once and say so in your reply.
3. Start it in the background with `npm run app:serve`: the same server, port and seed as the tests. Wait until
   it's ready: `curl -sf --retry 60 --retry-connrefused --retry-delay 1 http://127.0.0.1:3106/api/health`. Open full
   URLs (`http://127.0.0.1:3106/...`). Run `playwright-cli` from the repo root: its snapshots and logs go to
   `.playwright-cli/`, which git ignores.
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
- **`app/ui/components/`** (`@components`): reusable blocks, no suffix (`Header`, `CourseCard`), same folder layout. They
  are reached through pages (`signInPage.header.locators.signInLink`), never through fixtures. When and how to extract
  one: `page-object-creator` skill.
- **`app/ui/modals/`** (`@modals`): created with the app's first real dialog. The native `window.confirm` before
  deletes is handled inside the action with `page.once("dialog", ...)`.
- Dependencies go pages → modals → components, never upward.
- Import another layer through its alias (`import { env } from "@config"`), and files of the same layer by relative path
  (`./BaseController`, `../BasePage`), never through the layer's own alias.
- **`app/api/`** (`@api`): one controller per resource of the app's JSON API. Endpoints and headers live only there. Each
  endpoint has a typed method for setup (`createCourse`) and a `…Request` method that returns the raw response, for API
  tests. Tests get controllers from the fixtures in `api.ts`, never with `new`. Details: `api-controller-creator` skill.
- **`app/config/`** (`@config`): `env`, the validated environment variables (`BASE_URL`, `ADMIN_*`, `STUDENT_*`,
  `FAIL_ON_CONSOLE_ERRORS`), defined in `env.ts`. `.env.example` lists every variable.
- **`app/utils/`** (`@utils`): generic helpers without test data (session caching, console filtering). Created with
  its first helper.
- **`tests/fixtures/`** (`@fixtures`): one file per concern, merged in `index.ts`: `pages.ts` (page objects), `auth.ts`
  (signed-in users, new students), `api.ts` (controllers per user), `cleanup.ts` (deletes a test's users and courses),
  `console.ts` (console errors). **Register every new page object in `pages.ts` and every new controller in `api.ts`.**
  Details: `playwright-fixtures` skill.
- **`tests/data/`** (`@data`): only data used by several areas or by API specs. `users.ts` has
  `seededUsers.admin`/`.student` (from env) and `createStudentCredentials()`. `messages.ts` has the Ukrainian sentences
  that specs check (errors, confirms). Short labels, such as a badge's `У процесі`, stay in the spec. Data used by one
  area stays next to its specs as `<area>.data.ts`. Move it to `tests/data/` once a second area or an API spec needs it.
  Never import from another area's folder.
- **`tests/e2e/<area>/`** holds UI specs; **`tests/api/<area>/`** holds API specs.

## Writing tests

- Import `test`/`expect` from `@fixtures`, never from `@playwright/test`. Never write `new XPage(page)`.
- Use one spec file per plan group (scenarios that share a start route and sign-in state): a `describe` named after
  the group, `test.use(...)` at the top, data-driven loops inside. File names are in
  kebab case and name the group: `enrol.spec.ts`, `sign-in-errors.spec.ts`.
- Titles look like `[E2E-0201] Scenario name` (API specs: `[API-0201] ...`). IDs are unique across the repo. The prefix
  counts: `E2E-0601` and `API-0601` are two different IDs in the same block. Blocks of 100 per area: sign-up 01xx,
  sign-in 02xx, sign-out 03xx, session 04xx, courses 05xx, enrolment 06xx. A new area takes the next block that isn't in
  this list, `tests/` or `specs/`; the generator adds it here. IDs in the skills' and agents' examples are only
  illustrations. Never renumber. In data-driven tests, each row carries its own `testId`.
- Put tags in the details argument: `{ tag: ["@e2e", "@sign-in"] }` (`@api` instead of `@e2e` for API specs), in
  kebab case. Add `@smoke` or `@regression` only when the user asks.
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
- Unsure about a Playwright API? Check https://playwright.dev/docs. Without web access, search the API comments in
  `node_modules/playwright/types/test.d.ts` and `node_modules/playwright-core/types/types.d.ts`.

## Locators

Read the `playwright-locators` skill before you write or change a locator: which `getBy…` to prefer, scoping, exact
names and the app's quirks.

## Language

English for docs, plans, test titles, steps, tags and identifiers. App text is quoted exactly in Ukrainian, with an
English translation in brackets where it helps. Copy it from the source or the browser, never retype it: some of it
contains typographic characters such as `’`.

## Claude tooling in `.claude/`

- Skills: `dojo-lms-business-context` (domain facts, rules, messages and quirks; read it before planning, generating
  or healing tests), `page-object-creator`, `playwright-locators`, `playwright-fixtures`, `api-controller-creator`,
  `playwright-network`, `playwright-refactoring`, `playwright-cli` (vendor CLI reference).
- Agents: `playwright-test-planner` (writes `specs/<feature>.plan.md`), `playwright-test-generator` (turns a plan into
  specs and page-object changes), `playwright-test-healer` (runs tests with `--project=chromium` and debugs with
  `--debug=cli` + `playwright-cli attach`).
- `references/…` paths are relative to the skill's folder, `.claude/skills/<skill>/`.
- `playwright-cli` is a generic vendor copy: where it disagrees with this repo's rules, this repo wins. Never edit it.
  After updating the CLI, run `playwright-cli install --skills` and review the diff.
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
- [ ] API: `BaseController`, `UserController` and `CourseController`, only with the methods that tests and fixtures use, types files,
      `app/api/index.ts`. The target code is in the `api-controller-creator` skill (`references/ExampleController.md`).
- [ ] Data: `tests/data/` (`users.ts`, `courses.ts`, `messages.ts`), area `*.data.ts`; `STUDENT_EMAIL`,
      `STUDENT_PASSWORD` and `FAIL_ON_CONSOLE_ERRORS` in `env.ts` and `.env.example`; remove the root `utils/` folder.
- [ ] Specs: split per plan group; IDs, tags, `test.step`; inline Ukrainian messages moved to data; imports from
      `@fixtures`.
- [ ] ESLint, after the specs are migrated: report as errors `test`/`expect` imported from `@playwright/test` in specs,
      `new XPage(...)` in specs, tests without tags, and `force: true`.
- [ ] `.gitignore`: add `.auth/`.
- [ ] README: remove the false claim that tests run in "Chromium, Firefox and WebKit"; list all skills and agents, not
      only `playwright-cli`.
- [ ] Skill examples: cut each one down to a short template per pattern, and link to the real files for shared code (base
      classes, fixtures, helpers). If a template and the real code differ, the real code wins.
- [ ] Empty spec files: `tests/e2e/courses/courses.spec.ts`, `tests/e2e/dashboard/dashboard.spec.ts`.
