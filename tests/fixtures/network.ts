import { test as base } from "@playwright/test";

type HeldResponses = {
    /** The path of every request held so far. */
    heldPaths: string[];
    /** Lets the held requests and all later ones continue. */
    release: () => void;
};

type NetworkFixtures = {
    /** API requests sent by the test's page so far, such as `POST /api/auth/sign-up`. */
    apiRequests: string[];
    /** Holds the answers to the test page's requests for this path until `release` is called. */
    holdResponses: (pathname: string) => Promise<HeldResponses>;
    /** Answers the test page's requests to the video host with an empty body, so that no video is loaded. */
    stubVideoHost: () => Promise<void>;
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

    holdResponses: async ({ page }, use) => {
        await use(async (pathname) => {
            const heldPaths: string[] = [];
            let release!: () => void;
            const released = new Promise<void>((resolve) => {
                release = resolve;
            });

            await page.route(
                (url) => url.pathname === pathname,
                async (route) => {
                    heldPaths.push(new URL(route.request().url()).pathname);
                    await released;
                    await route.continue();
                },
            );

            return { heldPaths, release };
        });
    },

    stubVideoHost: async ({ page }, use) => {
        await use(async () => {
            await page.route(
                (url) => url.hostname === "video.example.test",
                (route) => route.fulfill({ status: 200, body: "" }),
            );
        });
    },
});
