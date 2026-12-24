# Dojo LMS e2e tests

End-to-end tests for [Dojo LMS Lite](https://github.com/Z3L3NIY/dojo.lms.lite), written with [Playwright](https://playwright.dev) and TypeScript. They run in Chromium, Firefox and WebKit.

Some of the tests are AI-generated. You can run them like any other test, but you need [Claude Code](https://code.claude.com/docs) to use the skills in this repository. See [AI-generated tests](#ai-generated-tests).

## Prerequisites

- **Git**, to clone the two repositories.
- **Node.js 22.17 or newer**, which includes npm. Check your version with `node -v`.
- **Port 3106 free** on your machine. The tests start the app there.
- **Claude Code**, only if you want to use the skills. You don't need it to run the tests.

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

3. Install the test dependencies and browsers.

    ```sh
    cd ../dojo-lms-pw-e2e
    npm ci
    npx playwright install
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

To run one file in one browser: `npm test -- tests/e2e/sign-in/sign-in.spec.ts --project=chromium`

## How the app is started

You don't need to start the app yourself. Playwright starts it at `http://127.0.0.1:3106` with a temporary, freshly seeded database, and stops it when the tests finish.

Playwright uses the app's last build, not its current source code. After you change or pull the app, use `npm run test:fresh`. Otherwise the tests check the old version.

## AI-generated tests

This project contains tests generated with AI. They are ordinary Playwright tests, so the commands above run them without Claude Code.

You need Claude Code to use the skills in `.claude/skills`:

| Skill            | What it does                                                             |
| ---------------- | ------------------------------------------------------------------------ |
| `playwright-cli` | Lets Claude control a browser to explore the app and work with the tests |

To use it:

1. [Install Claude Code](https://code.claude.com/docs/en/setup) and sign in.
2. Install the command-line tool that the skill uses.

    ```sh
    npm install -g @playwright/cli@latest
    ```

3. Start Claude Code in the root folder of this repository, so that it finds the skills.

    ```sh
    claude
    ```

4. Type `/playwright-cli` followed by what you want to do, or describe the task in your own words.

Review generated tests and run them before you commit them.

## Troubleshooting

- **`Missing environment variables`:** the `.env` file is missing or incomplete. Copy `.env.example` to `.env`, or add the listed variables to your existing `.env`.
- **`spawn ... ENOENT` when the tests start:** the app folder is missing. Check that `dojo.lms.lite` is next to this repository.
- **`http://127.0.0.1:3106/api/health is already used`:** another program is using port 3106, often an app left running from earlier. Stop it and run the tests again.
- **`Cannot find module ... server.js`:** the app hasn't been built. Run `npm run app:build`.
