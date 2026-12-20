import type { UserCredentials } from "../../../src/utils/create-user-credentials.js";

type SignInCredentials = Pick<UserCredentials, "email" | "password">;

export const INVALID_CREDENTIALS_ERROR = "Неправильний email або пароль";

export const clientValidationCases: {
    title: string;
    overrides: Partial<SignInCredentials>;
    invalidField: keyof SignInCredentials;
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
    overrides: Partial<SignInCredentials>;
    error: string;
}[] = [
    {
        title: "Email a@b is rejected by the server",
        overrides: { email: "a@b" },
        error: "Вкажіть коректний email",
    },
];
