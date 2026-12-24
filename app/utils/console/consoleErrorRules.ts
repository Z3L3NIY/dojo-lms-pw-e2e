export type ConsoleErrorRule = {
    /** Text, or part of it. */
    message: string | RegExp;
    /** URL of the failed resource or script, or part of it. */
    url?: string | RegExp;
    /** Why this error is expected. */
    reason: string;
};

export function matchesRule(
    rule: ConsoleErrorRule,
    message: string,
    url: string,
): boolean {
    return (
        matches(rule.message, message) &&
        (rule.url === undefined || matches(rule.url, url))
    );
}

function matches(pattern: string | RegExp, value: string): boolean {
    return typeof pattern === "string"
        ? value.includes(pattern)
        : value.search(pattern) !== -1;
}
