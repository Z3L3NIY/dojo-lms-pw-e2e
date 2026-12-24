import type { Credentials } from "@api";
import { messages } from "@data";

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

export const serverValidationCases: {
    testId: string;
    title: string;
    overrides: Partial<Credentials>;
    error: string;
}[] = [
    {
        testId: "E2E-0214",
        title: "Email a@b is rejected by the server",
        overrides: { email: "a@b" },
        error: messages.invalidEmail,
    },
];
