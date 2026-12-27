import type { Locator, Response } from "@playwright/test";

/** Clicks a button that asks through the native confirm, dismisses it and returns its text. */
export async function dismissConfirmAndGetText(
    button: Locator,
): Promise<string> {
    const page = button.page();
    const dialogPromise = page.waitForEvent("dialog");
    page.once("dialog", (dialog) => dialog.dismiss());
    await button.click();
    const dialog = await dialogPromise;
    return dialog.message();
}

/** Clicks the button, accepts the native confirm and waits for the response that follows. */
export async function acceptConfirm(
    button: Locator,
    isResponse: (response: Response) => boolean,
): Promise<{ confirmText: string; response: Response }> {
    const page = button.page();
    const dialogPromise = page.waitForEvent("dialog");
    const responsePromise = page.waitForResponse(isResponse);
    page.once("dialog", (dialog) => dialog.accept());
    await button.click();
    const dialog = await dialogPromise;
    return { confirmText: dialog.message(), response: await responsePromise };
}
