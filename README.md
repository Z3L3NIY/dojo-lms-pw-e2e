# Dojo LMS e2e tests

End-to-end tests for [Dojo LMS Lite](https://github.com/Z3L3NIY/dojo.lms.lite), written with [Playwright](https://playwright.dev) and TypeScript. They run in Chromium.

Some of the tests are AI-generated. You can run them like any other test, but you need [Claude Code](https://code.claude.com/docs) to use the skills and agents in this repository. See [AI-generated tests](#ai-generated-tests).

## Prerequisites

- **Git**, to clone the two repositories.
- **Node.js 22.17 or newer**, which includes npm. Check your version with `node -v`.
- **Port 3106 free** on your machine. The tests start the app there.
- **Claude Code**, only if you want to use the skills and agents. You don't need it to run the tests.

## Setup

1. Clone both repositories into the same parent folder. Keep the folder names, because the tests look for the app in `../dojo.lms.lite`.

    ```sh
    git clone https://github.com/Z3L3NIY/dojo.lms.lite.git
    git clone https://github.com/Z3L3NIY/dojo-lms-pw-e2e.git
    ```

2. Install the app's dependencies.

    ```sh
    cd dojo.lms.lite
    npm ci
    ```

3. Install the test dependencies and the browser.

    ```sh
    cd ../dojo-lms-pw-e2e
    npm ci
    npx playwright install chromium
    ```

4. Create your local `.env` file. The default values work as they are.

    ```sh
    cp .env.example .env
    ```

5. Build the app and run the tests.

    ```sh
    npm run test:fresh
    ```

## Commands

| Command               | What it does                                     |
| --------------------- | ------------------------------------------------ |
| `npm test`            | Run all tests against the last app build         |
| `npm run test:fresh`  | Rebuild the app, then run all tests              |
| `npm run test:ui`     | Open Playwright's UI mode                        |
| `npm run test:report` | Open the last HTML report                        |
| `npm run app:build`   | Rebuild the app without running tests            |
| `npm run app:serve`   | Start the app at port 3106 without running tests |
| `npm run check`       | Check lint, formatting and types, the same as CI |
| `npm run format`      | Format all files                                 |

To run one file: `npm test -- tests/e2e/sign-in/sign-in.spec.ts --project=chromium`

## How the app is started

You don't need to start the app yourself. Playwright starts it at `http://127.0.0.1:3106` with a temporary, freshly seeded database, and stops it when the tests finish.

Playwright uses the app's last build, not its current source code. After you change or pull the app, use `npm run test:fresh`. Otherwise the tests check the old version.

## AI-generated tests

This project contains tests generated with AI. They are ordinary Playwright tests, so the commands above run them without Claude Code.

You need Claude Code to use the skills and agents in this repository.

Skills (`.claude/skills`) tell Claude how to do one kind of task:

| Skill                       | What it covers                                                                 |
| --------------------------- | ------------------------------------------------------------------------------ |
| `dojo-lms-business-context` | How the app behaves: rules, roles, messages, seed data, HTTP API, known issues |
| `page-object-creator`       | Creating page objects and components                                           |
| `playwright-locators`       | Choosing and scoping locators                                                  |
| `playwright-fixtures`       | Fixtures: signed-in users, cleanup, console errors                             |
| `api-controller-creator`    | Creating API controllers and using them in tests                               |
| `playwright-network`        | Waiting for requests and checking them, native confirms                        |
| `playwright-refactoring`    | Moving, renaming or splitting code without changing what the tests check       |
| `playwright-cli`            | Controlling a browser to explore the app and work with the tests               |

Agents (`.claude/agents`) do a whole job. Use them in this order:

| Agent                       | What it does                                                       |
| --------------------------- | ------------------------------------------------------------------ |
| `playwright-test-planner`   | Explores the app and writes a test plan, `specs/<feature>.plan.md` |
| `playwright-test-generator` | Turns one group of a plan into tests                               |
| `playwright-test-healer`    | Finds out why tests fail, fixes wrong tests and reports app bugs   |

To use them:

1. [Install Claude Code](https://code.claude.com/docs/en/setup) and sign in.
2. Install the command-line tool that the agents and some skills use.

    ```sh
    npm install -g @playwright/cli@latest
    ```

3. Start Claude Code in the root folder of this repository, so that it finds the skills and agents.

    ```sh
    claude
    ```

4. Describe the task in your own words, and Claude picks the skills it needs. To choose yourself, type `/` and a skill's name, such as `/playwright-cli`, or name an agent: "Use the playwright-test-planner agent to plan tests for enrolment".

Review generated tests and run them before you commit them.

## Troubleshooting

- **`Missing environment variables`:** the `.env` file is missing or incomplete. Copy `.env.example` to `.env`, or add the listed variables to your existing `.env`.
- **`spawn ... ENOENT` when the tests start:** the app folder is missing. Check that `dojo.lms.lite` is next to this repository.
- **`http://127.0.0.1:3106/api/health is already used`:** another program is using port 3106, often an app left running from earlier. Stop it and run the tests again.
- **`Cannot find module ... server.js`:** the app hasn't been built. Run `npm run app:build`.
