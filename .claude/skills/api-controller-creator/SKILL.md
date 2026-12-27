---
name: api-controller-creator
description: Create or extend the API controllers of this repo (app/api/) for the Dojo LMS Lite HTTP API, and use them in tests. Use when the user asks for a controller or a new API method (users, courses, enrolment, chapters, exercises, homework, attachments), when an API test needs to send a request, when a test should prepare its data over HTTP instead of through the UI, or when a test, fixture or page object calls `request.post(...)` with an endpoint of its own.
---

# API controller creator

Controllers wrap the app's documented JSON API. They're the only place with endpoints and headers. Tests use them to
prepare data and to test the API itself.

`references/ExampleController.md` holds short templates: a create and a read, an upload, test data and specs.
The complete code is in `app/api/`.

Endpoints, bodies, statuses and messages are in `dojo-lms-business-context`, `references/api.md`.

## Files

```text
app/api/
  index.ts                     # exports every controller and its types
  BaseController.ts            # default headers, sending, status check; RequestOptions
  CourseController.ts          # endpoints and methods
  CourseController.types.ts    # what they send and return; no file if there are no types
```

- Consumers import from `@api`. Inside `app/api/`, import files directly (`./BaseController`), never through `@api`.
- A type belongs to its resource's types file, also when another controller returns it: `CourseController.types.ts`
  imports `Chapter` from `ChapterController.types.ts`.

## Which controller

| Controller             | Name in tests | Endpoints                                                                                                 |
| ---------------------- | ------------- | --------------------------------------------------------------------------------------------------------- |
| `UserController`       | `users`       | sign-up, sign-in, sign-out, delete user                                                                   |
| `CourseController`     | `courses`     | public list and details, admin list and details, create, update, delete                                   |
| `EnrolmentController`  | `enrolments`  | enrol, add student, remove student                                                                        |
| `ChapterController`    | `chapters`    | player read, admin read, create, update, delete, reorder, mark as read                                    |
| `ExerciseController`   | `exercises`   | create, update, delete, reorder, attempt                                                                  |
| `HomeworkController`   | `homework`    | submit, review                                                                                            |
| `AttachmentController` | `attachments` | upload, download, delete                                                                                  |
| `RouteController`      | `routes`      | health check; `sendRequest(method, path)` for pages, static files, unknown routes and unsupported methods |

Create a controller, and each of its methods, when a test or fixture needs it. Don't add others: a new endpoint goes to
the controller of its resource. Use `routes.sendRequest` only for an address that no other controller has.

## Two methods for each endpoint

```typescript
/** Returns the new course's ID. */
async createCourse(data: CourseData): Promise<string> {
    const response = await this.createCourseRequest(data);
    await this.checkStatus(response, 201);
    const { id } = (await response.json()) as { id: string };
    return id;
}

async createCourseRequest(
    data: unknown,
    options?: RequestOptions,
): Promise<APIResponse> {
    return this.send("POST", "/api/courses", { data }, options);
}
```

- **The typed method is for setup.** It calls the `…Request` method, checks the exact status with `checkStatus` and
  returns data. A failure throws an error with the URL, the status and the server's message.
- **The `…Request` method is for API tests.** It accepts any body, checks nothing and returns the raw `APIResponse`.
- Arguments: IDs from the path first, in URL order, then `data`, then `options`.
- Name methods after the action: `createCourse`, `enrol`, `submitHomework`. Reads are `get…`, admin reads `getAdmin…`.

What the typed method returns:

| Endpoint                                       | Returns                                     |
| ---------------------------------------------- | ------------------------------------------- |
| creates a course, chapter or exercise; uploads | `Promise<string>`: the ID                   |
| updates, deletes or answers `{"ok":true}`      | `Promise<void>`                             |
| exercise attempt                               | `Promise<boolean>`: `passed`                |
| sign-up, sign-in                               | `Promise<User>`                             |
| reads                                          | the typed body, such as `Promise<Course[]>` |

Return only what the server sent. Never build a `Course` from the data that was sent: the app trims titles, fills in
defaults and changes types.

## Bodies and headers

`send` adds `Origin` to POST, PATCH and DELETE, and `Content-Type: application/json` when there is `data`. Tests change
that through the arguments:

| To send                         | Write                                                             |
| ------------------------------- | ----------------------------------------------------------------- |
| an invalid body                 | `createCourseRequest({ title: "" })`                              |
| broken JSON                     | `createCourseRequest("{bad")`: strings are sent unchanged         |
| an empty JSON body              | `createCourseRequest("")`                                         |
| no `Origin`                     | `createCourseRequest(course, { headers: { Origin: undefined } })` |
| an invalid session              | `{ headers: { Cookie: "dojo_session=invalid" } }`                 |
| HEAD, not GET                   | `getCourseRequest(id, { asHead: true })`                          |
| no redirects followed           | `{ maxRedirects: 0 }`                                             |
| a body where the app reads none | `enrolBodyRequest(id, "{bad")`, `signOutBodyRequest("{bad")`      |

- **Don't pass a string to Playwright's `data` yourself**: with a JSON content type it turns `{bad` into the valid JSON
  `"{bad"`, and the test checks something else. `send` avoids that by sending a `Buffer`.
- No `data` means no body and no `Content-Type`: `{}` for `enroll`, `sign-out` and most deletes. Removing a student is
  the exception: a `DELETE` with a JSON body.
- Uploads use `{ multipart }` instead of `{ data }`; Playwright then sets the content type.

## Types

- What tests send is `<Entity>Data` (`CourseData`, `SignUpData`; sign-in uses `Credentials`). Fields the app has defaults
  for are optional.
- What the app returns is named after the entity (`Course`, `User`), with the view if there are several
  (`CourseDetails`, `AdminCourseDetails`). No type name ends in `Request` or `Response`.
- Returned types describe the raw JSON: `published: 0 | 1`, and an exercise's `options` and `tests` are `string`, because
  the app returns them as JSON text. Don't convert them in the controller.
- **PATCH resets the fields you leave out**, so update methods take `Required<CourseData>`.

## Using controllers in tests

Tests never write `new XController(...)`. `tests/fixtures/api.ts` provides all controllers per user:

| Fixture                  | Session                                                                             |
| ------------------------ | ----------------------------------------------------------------------------------- |
| `adminApi`               | the seeded admin                                                                    |
| `studentApi`             | the test's new student, the same one as `registeredStudent` and `signedInStudent`   |
| `guestApi`               | none at first; signing in or up gives it one                                        |
| `openApiAs(user)`        | another user, such as the seeded student; without an argument, another guest        |
| `signUpAnotherStudent()` | a second new student: their user data, `password` and `api`; deleted after the test |

```typescript
const courseId = await adminApi.courses.createCourse(course);
cleanup.addCourse(courseId); // right after creation

const response = await studentApi.courses.deleteCourseRequest(courseId);
expect(response.status()).toBe(403);
```

- Register every user and course created this way with `cleanup`, right after it's created.
- **Never call `signOut` on `adminApi`, or on `openApiAs` with a seeded account**: parallel tests share that session.
- `studentApi` and `signedInStudent` share one session too: signing out through the API signs out the browser.
- API specs that use only these fixtures don't start a browser.
- Fixtures and helpers (`auth.ts`, `cleanup.ts`, `getSession`) may construct a controller on a context they own and
  dispose of.

**To send the same request many times**, such as up to the sign-in limit, use `collectStatuses` from `@utils`. It sends
them one after another and returns the statuses:

```typescript
const statuses = await collectStatuses(20, () =>
    guestApi.users.signInRequest(credentials),
);
expect(statuses).toEqual(Array(20).fill(401));
```

**API tests check the status and the message**: `expect(response.status()).toBe(403)`, then
`expect(await response.json()).toEqual({ error: messages.adminRightsRequired })`. Never use `response.ok()`. The order
of checks is in `api.md`; send a request that is wrong in one way only.

## Rules

- A controller gets its `APIRequestContext` in the constructor. It never creates or disposes of one.
- Paths only (`/api/courses`): the base URL comes from the context.
- No `expect`, test data, credentials, retries or waits in controllers. One request per method.

## Workflow

1. Read the endpoint in `api.md`, then check it in the docs and the source as `AGENTS.md` says. If they disagree, report
   it as a possible app bug.
2. Add the types, the `…Request` method and the typed method. For a new controller, start from the
   template in the example.
3. Export a new controller and its types from `app/api/index.ts`, and add it to `createControllers` in
   `tests/fixtures/api.ts` under its name from the table above.
4. Stop the app if it's running, then run `npm run check` and the specs that use the method
   (`PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=chromium <spec file>`). If no spec uses it yet, say that it
   hasn't been checked against the app.
5. If the app answers differently from `api.md`, report it; don't edit `api.md` without the user's approval.
6. Change other controllers, tests and config only if that's part of the task.
