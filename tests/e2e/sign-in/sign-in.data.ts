import type { Credentials } from "@api";
import { createEmailOfLength, messages } from "@data";

export const clientValidationCases: {
    testId: string;
    title: string;
    overrides: Partial<Credentials>;
    invalidField: keyof Credentials;
}[] = [
    {
        testId: "E2E-0210",
        title: "Email without @ is blocked",
        overrides: { email: "not-an-email" },
        invalidField: "email",
    },
    {
        testId: "E2E-0211",
        title: "Password under 8 characters is blocked",
        overrides: { password: "1234567" },
        invalidField: "password",
    },
    {
        testId: "E2E-0212",
        title: "Empty email is blocked",
        overrides: { email: "" },
        invalidField: "email",
    },
    {
        testId: "E2E-0213",
        title: "Empty password is blocked",
        overrides: { password: "" },
        invalidField: "password",
    },
];

/** The longest password that the app accepts. */
export const longestPassword = "p".repeat(128);

/** Input over a field's limit. The rest belongs to a student with the longest password. */
export const overLimitCases: {
    testId: string;
    title: string;
    overrides: Partial<Credentials>;
    error: string;
}[] = [
    {
        testId: "E2E-0229",
        title: "Password over 128 characters shows an error",
        overrides: { password: `${longestPassword}p` },
        error: messages.passwordTooLong,
    },
    {
        testId: "E2E-0230",
        title: "Email over 254 characters shows an error",
        overrides: { email: createEmailOfLength(255) },
        error: messages.invalidEmail,
    },
];
