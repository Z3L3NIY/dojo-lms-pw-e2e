import type { APIResponse } from "@playwright/test";

/** The values of the response's `Set-Cookie` headers, as the server sent them. */
export function setCookieHeaders(response: APIResponse): string[] {
    return response
        .headersArray()
        .filter(({ name }) => name.toLowerCase() === "set-cookie")
        .map(({ value }) => value);
}

/** The attributes of a `Set-Cookie` header by lower-case name. A flag's value is empty. */
export function cookieAttributes(header: string): Record<string, string> {
    return Object.fromEntries(
        header
            .split(";")
            .slice(1)
            .map((attribute) => {
                const [name = "", value = ""] = attribute.trim().split("=");
                return [name.toLowerCase(), value];
            }),
    );
}
