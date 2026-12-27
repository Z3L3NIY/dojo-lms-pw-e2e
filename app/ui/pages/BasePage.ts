import type { Locator, Page } from "@playwright/test";
import { Header } from "@components";

export abstract class BasePage {
    /** Path only: Playwright adds `baseURL`. */
    abstract readonly url: string;

    readonly header: Header;

    protected readonly page: Page;

    constructor(page: Page) {
        this.page = page;
        this.header = new Header(page);
    }

    async open(): Promise<void> {
        await this.page.goto(this.url);
    }

    async reload(): Promise<void> {
        await this.page.reload();
    }

    /** The browser's Back button. */
    async goBack(): Promise<void> {
        // Inside the app it's a client-side navigation: no `load` event follows
        await this.page.goBack({ waitUntil: "commit" });
    }

    /** The browser's Forward button. */
    async goForward(): Promise<void> {
        // As in `goBack`
        await this.page.goForward({ waitUntil: "commit" });
    }

    /** A key or a combination, such as `Shift+Tab`, sent to the focused element. */
    async pressKey(key: string): Promise<void> {
        await this.page.keyboard.press(key);
    }

    /** Types into the focused element, key by key. */
    async typeText(text: string): Promise<void> {
        await this.page.keyboard.type(text);
    }

    /** Presses Tab until the element has the focus, and fails after `maxPresses` presses. */
    async pressTabUntil(target: Locator, maxPresses = 40): Promise<void> {
        await target.waitFor();
        for (let presses = 0; presses < maxPresses; presses++) {
            await this.pressKey("Tab");
            const focused = await target.evaluate(
                (element) => element === document.activeElement,
            );
            if (focused) return;
        }
        throw new Error(
            `No focus on ${target} after ${maxPresses} presses of Tab`,
        );
    }

    /** Focuses the element and presses Enter. */
    async pressEnterOn(target: Locator): Promise<void> {
        await target.press("Enter");
    }

    /** Clicks where the element is, also if it's disabled, to check that nothing happens then. */
    async forceClick(target: Locator): Promise<void> {
        // A normal click would wait until the element is enabled
        // eslint-disable-next-line playwright/no-force-option
        await target.click({ force: true });
    }

    /** How many pixels the page is wider than the screen: more than 0 means sideways scrolling. */
    async horizontalOverflow(): Promise<number> {
        return this.page.evaluate(() => {
            const { scrollWidth, clientWidth } = document.documentElement;
            return scrollWidth - clientWidth;
        });
    }

    /** On a phone the header doesn't stay on the screen while the page scrolls. */
    async scrollToTop(): Promise<void> {
        await this.page.evaluate(() => window.scrollTo(0, 0));
    }
}
