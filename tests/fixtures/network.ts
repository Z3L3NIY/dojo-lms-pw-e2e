import { test as base } from "@playwright/test";

type NetworkFixtures = {
    /** API requests sent by the test's page so far, such as `POST /api/auth/sign-up`. */
    apiRequests: string[];
};

export const test = base.extend<NetworkFixtures>({
    apiRequests: async ({ page }, use) => {
        const requests: string[] = [];
        page.on("request", (request) => {
            const { pathname } = new URL(request.url());
            if (pathname.startsWith("/api/")) {
                requests.push(`${request.method()} ${pathname}`);
            }
        });

        await use(requests);
    },
});
