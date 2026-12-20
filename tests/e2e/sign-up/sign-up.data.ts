// sign-up.data.ts
import type { UserCredentials } from "../../../src/utils/create-user-credentials.js";

type Field = "name" | "email" | "password";

export const clientValidationCases: {
    title: string;
    overrides: Partial<UserCredentials>;
    invalidField: Field;
}[] = [
    {
        title: "Email without @ is blocked",
        overrides: { email: "not-an-email" },
        invalidField: "email",
    },
    {
        title: "Password under 8 characters is blocked",
        overrides: { password: "1234567" },
        invalidField: "password",
    },
    {
        title: "1-character name is blocked",
        overrides: { name: "a" },
        invalidField: "name",
    },
    {
        title: "Empty name is blocked",
        overrides: { name: "" },
        invalidField: "name",
    },
    {
        title: "Empty email is blocked",
        overrides: { email: "" },
        invalidField: "email",
    },
    {
        title: "Empty password is blocked",
        overrides: { password: "" },
        invalidField: "password",
    },
];

export const serverValidationCases: {
    title: string;
    overrides: Partial<UserCredentials>;
    error: string;
}[] = [
    {
        title: "Email a@b is rejected by the server",
        overrides: { email: "a@b" },
        error: "Вкажіть коректний email",
    },
    {
        title: "Name of only spaces is rejected by the server",
        overrides: { name: "   " },
        error: "Вкажіть ім’я",
    },
];
