import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { request, type APIRequestContext } from "@playwright/test";
import { UserController, type Credentials } from "@api";
import { env } from "@config";

export type Session = Awaited<ReturnType<APIRequestContext["storageState"]>>;

const authFolder = path.resolve(import.meta.dirname, "../../../.auth");

/** Returns a working session of a seeded account: the cached one, or a new one if it's missing or no longer valid. */
export async function getSession(credentials: Credentials): Promise<Session> {
    const file = path.join(authFolder, `${credentials.email}.json`);
    const cached = await readSession(file);

    if (cached && (await isSessionValid(cached))) return cached;
    return createSession(credentials, file);
}

/** A missing file, or one that the other worker is still writing, counts as "no session". */
async function readSession(file: string): Promise<Session | undefined> {
    try {
        return JSON.parse(await readFile(file, "utf-8")) as Session;
    } catch {
        return undefined;
    }
}

/** The dashboard answers 200 to any signed-in user and redirects (307) everyone else to /sign-in. */
async function isSessionValid(session: Session): Promise<boolean> {
    const api = await request.newContext({
        baseURL: env.BASE_URL,
        storageState: session,
    });
    try {
        const response = await api.get("/dashboard", { maxRedirects: 0 });
        return response.status() === 200;
    } finally {
        await api.dispose();
    }
}

async function createSession(
    credentials: Credentials,
    file: string,
): Promise<Session> {
    const api = await request.newContext({ baseURL: env.BASE_URL });
    try {
        await new UserController(api).signIn(credentials);
        await mkdir(authFolder, { recursive: true });
        return await api.storageState({ path: file });
    } finally {
        await api.dispose();
    }
}
