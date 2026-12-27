import type { Credentials, RequestOptions } from "@api";
import { createEmailOfLength, createStudentCredentials, messages } from "@data";

export const serverValidationCases: {
    testId: string;
    title: string;
    /** `unknown` allows other types; `undefined` leaves the field out of the body. */
    overrides: Partial<Record<keyof Credentials, unknown>>;
    error: string;
}[] = [
    {
        testId: "API-0216",
        title: "Email without @ is rejected",
        overrides: { email: "not-an-email" },
        error: messages.invalidEmail,
    },
    {
        testId: "API-0217",
        title: "Email a@b is rejected",
        overrides: { email: "a@b" },
        error: messages.invalidEmail,
    },
    {
        testId: "API-0218",
        title: "Empty email is rejected",
        overrides: { email: "" },
        error: messages.invalidEmail,
    },
    {
        testId: "API-0219",
        title: "Password under 8 characters is rejected",
        overrides: { password: "1234567" },
        error: messages.shortPassword,
    },
    {
        testId: "API-0220",
        title: "Empty password is rejected",
        overrides: { password: "" },
        error: messages.shortPassword,
    },
    {
        testId: "API-0221",
        title: "Missing email is rejected",
        overrides: { email: undefined },
        error: messages.invalidEmail,
    },
    {
        testId: "API-0222",
        title: "Missing password is rejected",
        overrides: { password: undefined },
        error: messages.passwordRequired,
    },
    {
        testId: "API-0223",
        title: "Email with spaces around it is rejected",
        overrides: { email: ` ${createStudentCredentials().email} ` },
        error: messages.invalidEmail,
    },
    {
        testId: "API-0224",
        title: "Email over 254 characters is rejected",
        overrides: { email: createEmailOfLength(255) },
        error: messages.invalidEmail,
    },
    {
        testId: "API-0225",
        title: "Password over 128 characters is rejected",
        overrides: { password: "p".repeat(129) },
        error: messages.passwordTooLong,
    },
    {
        testId: "API-0226",
        title: "Password that isn't a string is rejected",
        overrides: { password: 123456789 },
        error: messages.passwordNotText,
    },
    {
        testId: "API-0228",
        title: "Email that isn't a string is rejected",
        overrides: { email: 12345 },
        error: messages.invalidEmail,
    },
];

/** Requests that are rejected before the password check: they don't count towards the limit. */
export const uncountedCases: {
    testId: string;
    title: string;
    /** Added to the credentials. */
    body: Record<string, unknown>;
    options: RequestOptions;
    status: number;
    error: string;
}[] = [
    {
        testId: "API-0230",
        title: "Requests with a foreign Origin don't count",
        body: {},
        options: { headers: { Origin: "http://evil.test" } },
        status: 403,
        error: messages.invalidOrigin,
    },
    {
        testId: "API-0231",
        title: "Requests that aren't sent as JSON don't count",
        body: {},
        options: { headers: { "Content-Type": "text/plain" } },
        status: 415,
        error: messages.jsonRequired,
    },
    {
        testId: "API-0232",
        title: "Requests with a body over the size limit don't count",
        // Over 128 KiB
        body: { padding: "x".repeat(131072) },
        options: {},
        status: 413,
        error: messages.requestTooLarge,
    },
];
