import type { SignUpData } from "@api";
import { createEmailOfLength, createStudentCredentials, messages } from "@data";

export const serverValidationCases: {
    testId: string;
    title: string;
    /** `unknown` allows other types; `undefined` leaves the field out of the body. */
    overrides: Partial<Record<keyof SignUpData, unknown>>;
    error: string;
}[] = [
    {
        testId: "API-0101",
        title: "Email a@b is rejected",
        overrides: { email: "a@b" },
        error: messages.invalidEmail,
    },
    {
        testId: "API-0102",
        title: "Name of only spaces is rejected",
        overrides: { name: "   " },
        error: messages.invalidName,
    },
    {
        testId: "API-0103",
        title: "Password under 8 characters is rejected",
        overrides: { password: "1234567" },
        error: messages.shortPassword,
    },
    {
        testId: "API-0118",
        title: "Name over 80 characters is rejected",
        overrides: { name: "a".repeat(81) },
        error: messages.nameTooLong,
    },
    {
        testId: "API-0119",
        title: "Email over 254 characters is rejected",
        overrides: { email: createEmailOfLength(255) },
        error: messages.invalidEmail,
    },
    {
        testId: "API-0120",
        title: "Password over 128 characters is rejected",
        overrides: { password: "p".repeat(129) },
        error: messages.passwordTooLong,
    },
    {
        testId: "API-0121",
        title: "Name of 1 character between spaces is rejected",
        overrides: { name: "  a  " },
        error: messages.invalidName,
    },
    {
        testId: "API-0122",
        title: "Email with spaces around it is rejected",
        overrides: { email: ` ${createStudentCredentials().email} ` },
        error: messages.invalidEmail,
    },
    {
        testId: "API-0123",
        title: "Missing name is rejected",
        overrides: { name: undefined },
        error: messages.nameRequired,
    },
    {
        testId: "API-0124",
        title: "Missing email is rejected",
        overrides: { email: undefined },
        error: messages.invalidEmail,
    },
    {
        testId: "API-0125",
        title: "Missing password is rejected",
        overrides: { password: undefined },
        error: messages.passwordRequired,
    },
    {
        testId: "API-0126",
        title: "Name that isn't a string is rejected",
        overrides: { name: 12345 },
        error: messages.nameNotText,
    },
    {
        testId: "API-0127",
        title: "Email that isn't a string is rejected",
        overrides: { email: 12345 },
        error: messages.invalidEmail,
    },
    {
        testId: "API-0128",
        title: "Password that isn't a string is rejected",
        overrides: { password: 123456789 },
        error: messages.passwordNotText,
    },
];
