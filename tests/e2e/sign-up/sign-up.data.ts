import type { SignUpData } from "@api";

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
