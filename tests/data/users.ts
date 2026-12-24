import type { Credentials, SignUpData } from "@api";
import { env } from "@config";

export const seededUsers = {
    admin: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD },
    student: { email: env.STUDENT_EMAIL, password: env.STUDENT_PASSWORD },
} satisfies Record<string, Credentials>;

/** Unique credentials that nobody has registered. */
export const createStudentCredentials = (
    overrides: Partial<SignUpData> = {},
): SignUpData => {
    const id = crypto.randomUUID();
    return {
        name: `student-${id}`,
        email: `student-${id}@example.test`,
        password: "Temp1234!",
        ...overrides,
    };
};
