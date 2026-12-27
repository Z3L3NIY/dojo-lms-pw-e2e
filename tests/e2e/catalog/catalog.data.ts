/**
 * For `toHaveURL`: the catalog whose URL has exactly these values of each listed parameter.
 * Parameters that aren't listed don't matter.
 */
export const catalogUrl =
    (expected: { q?: string[]; category?: string[] }) =>
    (url: URL): boolean =>
        url.pathname === "/courses" &&
        Object.entries(expected).every(
            ([name, values]) =>
                JSON.stringify(url.searchParams.getAll(name)) ===
                JSON.stringify(values),
        );
