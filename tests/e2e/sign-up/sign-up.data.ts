import type { SignUpData } from "@api";
import { createEmailOfLength, messages } from "@data";

type Field = "name" | "email" | "password";

export const clientValidationCases: {
    testId: string;
    title: string;
    overrides: Partial<SignUpData>;
    invalidField: Field;
}[] = [
    {
        testId: "E2E-0106",
        title: "Email without @ is blocked",
        overrides: { email: "not-an-email" },
        invalidField: "email",
    },
    {
        testId: "E2E-0107",
        title: "Password under 8 characters is blocked",
        overrides: { password: "1234567" },
        invalidField: "password",
    },
    {
        testId: "E2E-0108",
        title: "1-character name is blocked",
        overrides: { name: "a" },
        invalidField: "name",
    },
    {
        testId: "E2E-0109",
        title: "Empty name is blocked",
        overrides: { name: "" },
        invalidField: "name",
    },
    {
        testId: "E2E-0110",
        title: "Empty email is blocked",
        overrides: { email: "" },
        invalidField: "email",
    },
    {
        testId: "E2E-0111",
        title: "Empty password is blocked",
        overrides: { password: "" },
        invalidField: "password",
    },
];

type ServerErrorCase = {
    testId: string;
    title: string;
    overrides: Partial<SignUpData>;
    error: string;
};

/** The browser lets these through; the server rejects them. */
export const serverErrorCases: ServerErrorCase[] = [
    {
        testId: "E2E-0115",
        title: "Name of only spaces shows an error",
        overrides: { name: "   " },
        error: messages.invalidName,
    },
    {
        testId: "E2E-0116",
        title: "Email without a top-level domain is shown",
        overrides: { email: "a@b" },
        error: messages.invalidEmail,
    },
];

/** Input over a field's limit. */
export const overLimitCases: ServerErrorCase[] = [
    {
        testId: "E2E-0133",
        title: "Name over 80 characters shows an error",
        overrides: { name: "a".repeat(81) },
        error: messages.nameTooLong,
    },
    {
        testId: "E2E-0134",
        title: "Email over 254 characters shows an error",
        overrides: { email: createEmailOfLength(255) },
        error: messages.invalidEmail,
    },
    {
        testId: "E2E-0135",
        title: "Password over 128 characters shows an error",
        overrides: { password: "p".repeat(129) },
        error: messages.passwordTooLong,
    },
];
