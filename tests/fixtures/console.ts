import { test as base, type BrowserContext } from "@playwright/test";
import { env } from "@config";
import { knownConsoleErrors, matchesRule, type ConsoleErrorRule } from "@utils";

type ConsoleOptions = {
    /** Makes unignored console errors fail the test. */
    failOnConsoleErrors: boolean;
    /** Errors the test provokes on purpose, on top of `knownConsoleErrors`. */
    ignoredConsoleErrors: ConsoleErrorRule[];
};

type ConsoleFixtures = {
    consoleErrors: {
        errors: string[];
        /** Records the errors of every page in the context. */
        track: (context: BrowserContext) => void;
    };
};

export const test = base.extend<ConsoleOptions & ConsoleFixtures>({
    failOnConsoleErrors: [env.FAIL_ON_CONSOLE_ERRORS, { option: true }],
    ignoredConsoleErrors: [[], { option: true }],

    consoleErrors: async (
        { failOnConsoleErrors, ignoredConsoleErrors },
        use,
        testInfo,
    ) => {
        const errors: string[] = [];
        const rules = [...knownConsoleErrors, ...ignoredConsoleErrors];
        const record = (message: string, source: string) => {
            if (rules.some((rule) => matchesRule(rule, message, source))) {
                return;
            }
            errors.push(`${message}\nSource: ${source}`);
        };

        await use({
            errors,
            track: (context) => {
                context.on("console", (message) => {
                    if (message.type() !== "error") return;
                    record(message.text(), message.location().url);
                });
                context.on("weberror", (webError) => {
                    const { name, message } = webError.error();
                    record(
                        `${name}: ${message}`,
                        webError.page()?.url() ?? "unknown page",
                    );
                });
            },
        });

        if (errors.length === 0) return;

        const report = `${errors.length} console error(s):\n\n${errors.join("\n\n")}`;
        testInfo.annotations.push({
            type: "console errors",
            description: report,
        });
        await testInfo.attach("console-errors.txt", {
            body: report,
            contentType: "text/plain",
        });

        // Don't hide the real failure of a test that has already failed
        const passedSoFar = testInfo.status === testInfo.expectedStatus;
        if (failOnConsoleErrors && passedSoFar) throw new Error(report);
    },

    // Tracks every browser test without `auto`, which would also start a browser for API specs
    context: async ({ context, consoleErrors }, use) => {
        consoleErrors.track(context);
        await use(context);
    },
});
