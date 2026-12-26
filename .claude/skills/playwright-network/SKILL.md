---
name: playwright-network
description: Rules for network waits and request checks in this repo's Playwright tests (page.waitForResponse, page.waitForRequest, page.route) and for the native confirm before deletes. Use when a page object action must return the ID of a user or course created through the UI so that the test can register it for cleanup, when a test checks what the browser sent, that nothing was sent, or how the UI handles a failed or slow request, when a test cancels a delete or checks the confirm's text, or when a save gets lost or a test is flaky because it moves on before a request has finished.
---

# Network waits

Docs: [page.waitForResponse](https://playwright.dev/docs/api/class-page#page-wait-for-response),
[page.waitForRequest](https://playwright.dev/docs/api/class-page#page-wait-for-request),
[dialogs](https://playwright.dev/docs/dialogs). Check them when unsure.

`references/ExampleNetworkWait.md` holds complete code for an action that returns an ID, and its spec with cleanup.
Read it before writing such an action. App behaviour and code were checked on 2026-12-23 in the running app.
Endpoints and bodies are in `dojo-lms-business-context`, `references/api.md`.

## What the app sends

- A form or button that changes data sends **one** `/api/...` request. If it succeeds, the app then sends several
  `GET ...?_rsc=...` requests that refresh the page and preload links. Never wait for those.
- No API request is sent when the browser blocks a form (empty required field), when a confirm is dismissed, and when
  JavaScript exercise code ends in an `alert`. The catalog search is a normal page load.

## Do you need a wait?

Usually not: every action has a visible result, and a web-first assertion on it is enough.

| The test needs                                     | Use                                                            |
| -------------------------------------------------- | -------------------------------------------------------------- |
| to know that an action has worked                  | no network wait: check the visible result                      |
| the ID of a user or course created through the UI  | `waitForResponse` inside the page object action                |
| to check what the browser sent                     | `waitForRequest` in an action that returns the request         |
| to check that nothing was sent                     | the `apiRequests` fixture                                      |
| to see how the UI handles a failed or slow request | a fixture in `network.ts`, such as `holdResponses`             |
| to check a status or an error body                 | an API test with a controller (`api-controller-creator` skill) |

**Check the visible result before you leave the page or read the data elsewhere** (`goto`, `reload`, a second tab or
user, the API). Leaving earlier can cancel the request: with a slow server, `Зберегти курс` followed at once by `goto`
lost the change.

- Saving shows `Збережено` in the form. Scope it to that form: several can show it at once.
- Uploading a file, changing the order and enrolling don't show it: check the list or the new link. After a redirect,
  check the URL; after a delete without one, check that the item is gone.

## Rules

1. **Start waiting before the action.** After the click, the response may already be gone.

    ```typescript
    const responsePromise = this.page.waitForResponse(isCreateCourse);
    await this.attemptCreateCourse(course);
    const response = await responsePromise;
    expect(response.status(), await response.text()).toBe(201);
    ```

2. **Match the exact path and the method**, in a named function. `url().includes("/api/courses")` also matches chapters,
   students and files.
3. **Don't filter by status.** A 400 would then end in a timeout instead of showing the server's message. Check the
   status after the wait, with the body as the message.
4. **The page object owns the wait**, never the spec. If the test checks the request or the response, add an action that
   returns it: `enrolAndGetResponse()`, `openAndGetRequest()`.
5. **If the wait times out**, the request was probably never sent: look for a field blocked by the browser or a
   dismissed confirm before you change the predicate. Don't raise the timeout.
6. **Don't mock the app's API** to replace real behaviour. `page.route` is only for failures and delays that the app
   can't produce itself.

## Check what was sent

The action in the page object:

```typescript
/** Also returns the browser's request, for tests that check it. */
async saveAndGetRequest(courseId: string): Promise<Request> {
    const requestPromise = this.page.waitForRequest(
        (request) =>
            new URL(request.url()).pathname === `/api/courses/${courseId}` &&
            request.method() === "PATCH",
    );
    await this.courseForm.save();
    return requestPromise;
}
```

The check in the spec:

```typescript
const request = await adminCoursePage.saveAndGetRequest(courseId);
expect(request.postDataJSON()).toMatchObject({ published: false });
```

**That nothing was sent**: take `apiRequests` from the fixtures, and check that it's empty after a check of the UI. Never
wait for a timeout to prove it.

```typescript
await expect(signInPage.locators.emailInput).toBeFocused();
expect(apiRequests).toEqual([]);
```

The list holds every `/api/...` request that the test's page has sent since the test started, as `POST /api/courses`. So
prepare data with controllers: their requests aren't in it. Neither are those of other tabs and browsers.

## Native confirm

The action that accepts the confirm is in the `page-object-creator` skill ("Dialogs"). For the other cases:

- **Cancelling** is a second action, such as `cancelDeleteCourse()`: the same code with `dialog.dismiss()`. The spec
  then reloads the page and checks that the item is still there and that `apiRequests` is empty. The list matters: the
  reload could cancel a request sent by mistake.
- **The text** is returned by a second action around the normal one, and checked in the spec. The normal action must
  accept or dismiss the confirm, or the click would hang.

    ```typescript
    /** Also returns the confirm's text, for tests that check it. */
    async deleteCourseAndGetConfirmText(): Promise<string> {
        const dialogPromise = this.page.waitForEvent("dialog");
        await this.deleteCourse();
        const dialog = await dialogPromise;
        return dialog.message();
    }
    ```

## Failed and slow requests

Routes are set up by fixtures in `tests/fixtures/network.ts`. Call them after opening the page and before the action.

- **Network failure:** no fixture yet; the first test that needs it adds one with
  `route.abort()`. Check that the alert says `Помилка мережі`, the input is still there and the button is enabled again. Known issue Q10 has the exceptions. Chromium logs `net::ERR_FAILED`: declare it in `ignoredConsoleErrors`.
- **Slow server:** `const held = await holdResponses("/api/courses")`, then the action, the checks and `held.release()`.
  First check with `expect.poll(() => held.heldPaths)` that a request is held (example: E2E-0306). Use it to check the
  disabled button `Зачекайте…`.
  What the request creates still needs cleanup.
