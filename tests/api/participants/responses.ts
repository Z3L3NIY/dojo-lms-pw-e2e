import type { APIResponse } from "@playwright/test";
import { expect } from "@fixtures";

export async function expectOk(response: APIResponse): Promise<void> {
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
}

export async function expectError(
    response: APIResponse,
    status: number,
    error: string,
): Promise<void> {
    expect(response.status()).toBe(status);
    expect(await response.json()).toEqual({ error });
}
