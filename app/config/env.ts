import { existsSync } from "node:fs";
import path from "node:path";
import { bool, cleanEnv, email, str, url } from "envalid";

const envFile = path.resolve(import.meta.dirname, "../../.env");
if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
}

export const env = cleanEnv(process.env, {
    BASE_URL: url({
        desc: "Address of the app under test.",
    }),
    CI: bool({ default: false }),
    ADMIN_EMAIL: email({
        desc: "Email of the seeded admin. See .env.example.",
    }),
    ADMIN_PASSWORD: str({
        desc: "Password of the seeded admin. See .env.example.",
    }),
    STUDENT_EMAIL: email({
        desc: "Email of the seeded student. See .env.example.",
    }),
    STUDENT_PASSWORD: str({
        desc: "Password of the seeded student. See .env.example.",
    }),
    FAIL_ON_CONSOLE_ERRORS: bool({ default: false }),
});
