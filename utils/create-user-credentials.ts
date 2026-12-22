export type UserCredentials = { name: string; email: string; password: string };

const DEFAULT_PASSWORD = "Temp1234!";

export const createUserCredentials = (
    overrides: Partial<UserCredentials> = {},
): UserCredentials => {
    const name = `student-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return {
        name,
        email: `${name}@test.com`,
        password: DEFAULT_PASSWORD,
        ...overrides,
    };
};
