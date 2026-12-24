import type { SignUpData } from "@api";
import { messages } from "@data";

export const serverValidationCases: {
    testId: string;
    title: string;
    overrides: Partial<SignUpData>;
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
];
