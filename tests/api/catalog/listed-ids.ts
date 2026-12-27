import type { APIResponse } from "@playwright/test";

/** The IDs of the courses in a response of the public list. */
export async function listedIds(response: APIResponse): Promise<string[]> {
    const courses = (await response.json()) as { id: string }[];
    return courses.map(({ id }) => id);
}
