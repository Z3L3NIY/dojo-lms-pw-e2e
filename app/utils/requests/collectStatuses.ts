import type { APIResponse } from "@playwright/test";

/**
 * Sends a request `times` times, one after another, and returns the statuses in that order.
 * `sendRequest` gets the request's index, starting at 0.
 */
export async function collectStatuses(
    times: number,
    sendRequest: (index: number) => Promise<APIResponse>,
): Promise<number[]> {
    const statuses: number[] = [];
    for (let index = 0; index < times; index++) {
        const response = await sendRequest(index);
        statuses.push(response.status());
    }
    return statuses;
}
