# Dojo LMS e2e tests

End-to-end tests for [Dojo LMS Lite](https://github.com/Z3L3NIY/dojo.lms.lite), written with [Playwright](https://playwright.dev) and TypeScript. They run in Chromium, Firefox and WebKit.

## Setup

You need Node.js 22.17 or newer.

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
| `npm run check`       | Check lint, formatting and types, the same as CI |
| `npm run format`      | Format all files                                 |

To run one file in one browser: `npm test -- tests/e2e/login/login.spec.ts --project=chromium`

## How the app is started

You don't need to start the app yourself. Playwright starts it at `http://127.0.0.1:3106` with a temporary, freshly seeded database, and stops it when the tests finish.

Playwright uses the app's last build, not its current source code. After you change or pull the app, use `npm run test:fresh`. Otherwise the tests check the old version.

## Troubleshooting

- **`Missing environment variables`:** the `.env` file is missing or incomplete. Copy `.env.example` to `.env`, or add the listed variables to your existing `.env`.
- **`spawn ... ENOENT` when the tests start:** the app folder is missing. Check that `dojo.lms.lite` is next to this repository.
- **`Cannot find module ... server.js`:** the app hasn't been built. Run `npm run app:build`.
