import { defineConfig, devices } from "@playwright/test";
import { env } from "@config";

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
    testDir: "./tests",
    /* Run tests in files in parallel */
    fullyParallel: true,
    /* Fail the build on CI if you accidentally left test.only in the source code. */
    forbidOnly: !!env.CI,
    /* Retry on CI only, so flaky tests are visible locally. */
    retries: env.CI ? 1 : 0,
    /* The app hashes at most 2 passwords at once and answers 429 to the rest. More workers make sign-up and sign-in fail. */
    workers: 2,
    /* Reporter to use. See https://playwright.dev/docs/test-reporters */
    reporter: env.CI
        ? [["list"], ["github"], ["html", { open: "never" }]]
        : "html",
    /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
    use: {
        /* Base URL to use in actions like `await page.goto('')`. */
        baseURL: env.BASE_URL,

        /* Keep a trace for every failed attempt. See https://playwright.dev/docs/trace-viewer */
        trace: "retain-on-failure",
    },

    /* Configure projects for major browsers */
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
        },

        // {
        //     name: "firefox",
        //     use: { ...devices["Desktop Firefox"] },
        // },

        // {
        //     name: "webkit",
        //     use: { ...devices["Desktop Safari"] },
        // },

        /* Test against mobile viewports. */
        // {
        //   name: 'Mobile Chrome',
        //   use: { ...devices['Pixel 5'] },
        // },
        // {
        //   name: 'Mobile Safari',
        //   use: { ...devices['iPhone 12'] },
        // },

        /* Test against branded browsers. */
        // {
        //   name: 'Microsoft Edge',
        //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
        // },
        // {
        //   name: 'Google Chrome',
        //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
        // },
    ],

    /* Run your local dev server before starting the tests */
    webServer: {
        command: "node scripts/e2e-server.mjs",
        cwd: "../dojo.lms.lite",
        url: new URL("/api/health", env.BASE_URL).href,
        reuseExistingServer: false,
        timeout: 60_000,
    },
});
