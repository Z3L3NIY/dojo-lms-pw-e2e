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

/** A unique, valid email of exactly `length` characters, at least 80. */
export const createEmailOfLength = (length: number): string => {
    // The longest local part that is valid, unique by its start
    const localPart = crypto.randomUUID().padEnd(64, "a");
    // What is left after "@" and ".test", in labels of at most 63 characters
    const domain = "d"
        .repeat(length - localPart.length - "@.test".length)
        .replace(/(d{63})d(?=d)/g, "$1.");
    return `${localPart}@${domain}.test`;
};
