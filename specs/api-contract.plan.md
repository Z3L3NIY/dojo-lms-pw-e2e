# API Contract Test Plan

## Application Overview

The JSON API of Dojo LMS Lite has one contract for every client: how it rejects a body it can't read, how it answers unknown routes, methods and IDs, that it checks the sender before the body, which headers its responses carry, that the health check is public, that invalid fields are named in Ukrainian and nothing is saved, and that HEAD works like GET. A hole here gives 500s, private data in shared caches, clickjacking or unclear errors. Features F-105 to F-110, F-129 and F-130. Tests of other areas already cover: 415 and 413 at sign-in (API-0231, API-0232); the upload form and its size limit (API-1508 to API-1516); `Origin`, session and role checks with valid bodies (API-0701 to API-0779); another course's chapter, exercise, file and submission (API-0780 to API-0795); unknown course IDs in the public and admin course reads, PATCH, DELETE, participants and upload (API-0517 to API-0519, API-1408, API-1409, API-1517, API-1518, API-1603); unknown or deleted chapter, exercise, file, submission and user (API-0920, API-1302, API-1365, API-1519, API-1706); the field rules of sign-up, sign-in, courses, chapters, exercises, attempts, homework, review and participants (API-0101 to API-0128, API-0216 to API-0228, API-0503 to API-0515, API-0807 to API-0809, API-0904, API-0905, API-0915 to API-0917, API-1303 to API-1360, API-1406, API-1412); `nosniff` and `no-store` on a file download (API-1501).

## Test Scenarios

### 1. Rejected request bodies

**Start:** API · every route that reads a JSON body
**File:** `tests/api/api-contract/body-errors.spec.ts`
**Tags:** `@api`, `@api-contract`
**Notes:** the routes R01 to R16 below, with their valid bodies, are used by scenarios 1.1, 3.1 and 6. A course body padded to a size is JSON with an extra field `pad`, which the app ignores.
`BaseController.send` allows only GET, POST, PATCH and DELETE and adds `Origin` to all but GET. Playwright adds `Content-Type: application/octet-stream` to a string or Buffer sent without one, so "no `Content-Type`" is possible only without a body; `BaseController` sets `application/json` whenever `data` is given.

**Own course**, created through the API: a published course with one published chapter (homework) and one quiz (`options`: `["a","b"]`, `answer`: `0`); a new student enrolled in it who has sent homework (`<submissionId>` from their lesson). `C` = `/api/courses/<courseId>`, `H` = `C/chapters/<chapterId>`, `E` = `H/exercises`.

| #   | Request                          | Valid body                                                                      |
| --- | -------------------------------- | ------------------------------------------------------------------------------- |
| R01 | `POST /api/auth/sign-up`         | `{"name":"QA","email":"<unused>","password":"Valid1234!"}`                      |
| R02 | `POST /api/auth/sign-in`         | `{"email":"<unused>","password":"Valid1234!"}`                                  |
| R03 | `POST /api/courses`              | `{"title":"QA <unique>"}`                                                       |
| R04 | `PATCH C`                        | `{"title":"QA Changed"}`                                                        |
| R05 | `POST C/students`                | `{"email":"<the student>"}`                                                     |
| R06 | `DELETE C/students`              | `{"email":"<the student>"}`                                                     |
| R07 | `POST C/chapters`                | `{"title":"QA Chapter"}`                                                        |
| R08 | `PATCH H`                        | `{"title":"QA Changed"}`                                                        |
| R09 | `POST C/chapters/reorder`        | `{"ids":["<chapterId>"]}`                                                       |
| R10 | `POST E`                         | `{"title":"QA Quiz","kind":"QUIZ","prompt":"p","options":["a","b"],"answer":0}` |
| R11 | `PATCH E/<quizId>`               | the same as R10                                                                 |
| R12 | `POST E/reorder`                 | `{"ids":["<quizId>"]}`                                                          |
| R13 | `PATCH C/reviews/<submissionId>` | `{"status":"ACCEPTED","feedback":""}`                                           |
| R14 | `POST E/<quizId>/attempt`        | `{"answer":0}`                                                                  |
| R15 | `POST H/progress`                | `{"done":true}`                                                                 |
| R16 | `POST H/homework`                | `{"content":"Відповідь"}`                                                       |

#### 1.1. Every JSON route rejects a body it can't read (data-driven)

**Setup:** the own course

**Steps:**

1. As the admin, read `GET /api/admin/courses/<courseId>`, `GET /api/admin/courses/<courseId>/chapters/<chapterId>` and `GET H`; as the student, read `GET H`
    - expect: status 200 each
2. As the admin, send R01 to R16, each as its own step, changed as the table says
    - expect: each answers the status and the error from the table
3. Read the four responses of step 1 again
    - expect: each is the same as before

| ID       | Priority | Scenario name                                     | Change to each request                         | Status | Error                                                      | Implemented |
| -------- | -------- | ------------------------------------------------- | ---------------------------------------------- | ------ | ---------------------------------------------------------- | ----------- |
| API-1801 | P2       | Broken JSON is rejected                           | the valid body without its last character      | 400    | `Некоректний JSON` [Invalid JSON]                          | yes         |
| API-1802 | P2       | A body that isn't sent as JSON is rejected        | `Content-Type: text/plain`                     | 415    | `Потрібен application/json` [application/json is required] | yes         |
| API-1803 | P2       | A body of 128 KiB and one byte is rejected        | the valid body with `pad`, 131073 bytes in all | 413    | `Завеликий запит` [Request too large]                      | yes         |
| API-1804 | P2       | A JSON array instead of an object is rejected     | the body is the valid body inside a JSON array | 400    | `Потрібен JSON-об’єкт` [A JSON object is required]         | yes         |
| API-1805 | P3       | A request without a body and `Content-Type` fails | no body and no `Content-Type` header           | 415    | `Потрібен application/json`                                | yes         |

#### 1.2. The `Content-Type` must be exactly `application/json` in lower case (data-driven)

**Setup:** none

**Steps:**

1. As the admin, send `POST /api/courses` with `{"title":"QA <unique>"}` and the header from the table
    - expect: the status and the body from the table

| ID       | Priority | Scenario name                              | `Content-Type`                    | Status | Body                                    | Implemented |
| -------- | -------- | ------------------------------------------ | --------------------------------- | ------ | --------------------------------------- | ----------- |
| API-1806 | P2       | A charset after `application/json` is fine | `application/json; charset=utf-8` | 201    | has a string `id`                       | yes         |
| API-1807 | P3       | `APPLICATION/JSON` is rejected             | `APPLICATION/JSON`                | 415    | `{"error":"Потрібен application/json"}` | yes         |

#### 1.3. [API-1808] A body of exactly 128 KiB is accepted

**Priority:** P3
**Implemented:** yes

**Steps:**

1. As the admin, send `POST /api/courses` with a body of exactly 131072 bytes: `{"title":"QA <unique>","pad":"<Cyrillic я …>"}`, filled with `я` (2 bytes each) and one `x` if a byte is left
    - expect: status 201, a string `id` (the body has about 65600 characters, so the limit counts bytes)

#### 1.4. [API-1809] Sign-out and enrolment don't read a body

**Priority:** P3
**Implemented:** yes
**Setup:** a published course, created through the API

**Steps:**

1. As a new student, send `POST /api/courses/<courseId>/enroll` with `Content-Type: text/plain` and the body `{bad`
    - expect: status 200, `{"ok":true}`
2. Send `POST /api/auth/sign-out` with the same header and body
    - expect: status 200, `{"ok":true}`

#### 1.5. A type that only contains `application/json` is rejected (data-driven)

**Possible bug:** B17: the app accepts any `Content-Type` that contains the text `application/json`.

**Steps:**

1. As the admin, send `POST /api/courses` with the body `{}` and the header from the table (`{}` has no title, so no course is created while the bug exists)
    - expect: status 415, error `Потрібен application/json`

| ID       | Priority | Scenario name                                          | `Content-Type`                   | Implemented |
| -------- | -------- | ------------------------------------------------------ | -------------------------------- | ----------- |
| API-1843 | P3       | `application/json` as a parameter is rejected          | `text/plain; x=application/json` | yes         |
| API-1844 | P3       | A type that starts with `application/json` is rejected | `application/jsonx`              | yes         |

### 2. Unknown routes, methods and IDs

**Start:** API · any `/api/…` path
**File:** `tests/api/api-contract/routes-and-methods.spec.ts`
**Tags:** `@api`, `@api-contract`
**Notes:** POST, PATCH and DELETE need the app's own `Origin`, or the answer is 403.

#### 2.1. [API-1810] A method that a route doesn't support answers 404

**Priority:** P2
**Implemented:** yes
**Setup:** a published course, created through the API

**Steps:**

1. As the admin, send `PATCH /api/courses`, `DELETE /api/courses`, `POST /api/courses/<courseId>`, `GET /api/auth/sign-in` and `POST /api/health`, each as its own step
    - expect: each answers status 404, body `{"error":"Маршрут не знайдено"}` [Route not found], `Content-Type` `application/json`

#### 2.2. [API-1811] An unknown route answers 404

**Priority:** P2
**Implemented:** yes

**Steps:**

1. As a guest, send GET, POST, PATCH and DELETE to `/api/nothing`, each as its own step
    - expect: each answers status 404, body `{"error":"Маршрут не знайдено"}`, `Content-Type` `application/json`

#### 2.3. An unknown ID answers 404 with a JSON error (data-driven)

**Setup:** a published course with one chapter, created through the API

**Steps:**

1. As the admin, send the request from the table, with `unknown-<random UUID>` in place of `<unknownId>`
    - expect: status 404 and the error from the table

| ID       | Priority | Scenario name                       | Request                                                                    | Body   | Error                                     | Implemented |
| -------- | -------- | ----------------------------------- | -------------------------------------------------------------------------- | ------ | ----------------------------------------- | ----------- |
| API-1812 | P3       | Unknown course can't be enrolled in | `POST /api/courses/<unknownId>/enroll`                                     | none   | `Курс не знайдено` [Course not found]     | yes         |
| API-1813 | P3       | Unknown chapter can't be read       | `GET /api/admin/courses/<courseId>/chapters/<unknownId>`                   | none   | `Розділ не знайдено` [Chapter not found]  | yes         |
| API-1814 | P3       | Unknown exercise can't be replaced  | `PATCH /api/courses/<courseId>/chapters/<chapterId>/exercises/<unknownId>` | as R10 | `Вправу не знайдено` [Exercise not found] | yes         |

#### 2.4. [API-1815] PUT answers 405 with an empty body

**Priority:** P3
**Implemented:** yes

**Steps:**

1. As a guest, without `Origin`, send `PUT /api/courses`, `PUT /api/health` and `PUT /api/nothing`, each as its own step
    - expect: each answers status 405, an empty body and no `Allow` header

### 3. Access is checked before the body

**Start:** API · routes that need a session and read a body
**File:** `tests/api/api-contract/access-before-body.spec.ts`
**Tags:** `@api`, `@api-contract`
**Notes:** the own course and the routes R03 to R16 are those of group 1. The admin routes are R03 to R13.

#### 3.1. A student and a guest get the access error for a bad body on an admin route (data-driven)

**Setup:** the own course

**Steps:**

1. As a new student, send R03 to R13 with the body from the table, each as its own step
    - expect: status 403, error `Потрібні права адміністратора` [Admin rights required]
2. As a guest, send the same requests
    - expect: status 401, error `Увійдіть до облікового запису` [Sign in to your account]
3. As the admin, send `GET /api/admin/courses/<courseId>`
    - expect: status 200, the title and the chapter are unchanged

| ID       | Priority | Scenario name                                 | `Content-Type`     | Body                                 | Implemented |
| -------- | -------- | --------------------------------------------- | ------------------ | ------------------------------------ | ----------- |
| API-1816 | P2       | Invalid fields don't show to the wrong sender | `application/json` | `{}`                                 | yes         |
| API-1817 | P2       | Broken JSON doesn't show to the wrong sender  | `application/json` | `{bad`                               | yes         |
| API-1818 | P2       | A wrong content type comes after access       | `text/plain`       | `{}`                                 | yes         |
| API-1819 | P2       | An oversized body comes after access          | `application/json` | `{"pad":"…"}` of 131073 bytes in all | yes         |

#### 3.2. [API-1820] Progress, homework and attempts check the content type before the session

**Priority:** P2
**Implemented:** yes

**Steps:**

1. As a guest, send `POST …/progress`, `POST …/homework` and `POST …/exercises/<exerciseId>/attempt` of the demo course's first chapter and one of its exercises, each as its own step, with `Content-Type: text/plain` and the body `{}`
    - expect: each answers status 415, error `Потрібен application/json`

#### 3.3. [API-1821] An unenrolled student gets 403 for invalid homework and answers

**Priority:** P2
**Implemented:** yes
**Setup:** the own course; a second new student who isn't enrolled

**Steps:**

1. As the unenrolled student, send `POST H/homework` with `{"content":1}`
    - expect: status 403, error `Спочатку запишіться на курс` [Enrol in the course first]
2. Send `POST E/<quizId>/attempt` with `{"answer":"x"}`
    - expect: status 403, the same error

#### 3.4. [API-1822] An upload is refused before its body is read

**Priority:** P3
**Implemented:** yes
**Setup:** a published course, created through the API

**Steps:**

1. As a new student, send `POST /api/courses/<courseId>/attachments` with `Content-Type: text/plain` and the body `x`
    - expect: status 403, error `Потрібні права адміністратора`
2. As a guest, send the same request
    - expect: status 401, error `Увійдіть до облікового запису`

#### 3.5. A wrong read mark doesn't show to the wrong sender (data-driven)

**Possible bug:** B16: `progress` checks `done` before the session and access, so both senders get 400.
**Setup:** the own course; a second new student who isn't enrolled

**Steps:**

1. As the sender from the table, send `POST H/progress` with `{"done":"yes"}`
    - expect: the status and the error from the table

| ID       | Priority | Scenario name                                        | Sender                 | Status | Error                           | Implemented |
| -------- | -------- | ---------------------------------------------------- | ---------------------- | ------ | ------------------------------- | ----------- |
| API-1840 | P3       | Guest gets 401 for an invalid read mark              | guest                  | 401    | `Увійдіть до облікового запису` | yes         |
| API-1841 | P3       | Unenrolled student gets 403 for an invalid read mark | the unenrolled student | 403    | `Спочатку запишіться на курс`   | yes         |

#### 3.6. [API-1842] Progress, homework and attempts check size and JSON before the session

**Priority:** P3
**Implemented:** yes

**Steps:**

1. As a guest, send `POST …/progress`, `POST …/homework` and `POST …/exercises/<exerciseId>/attempt` of the demo course's first chapter and one of its exercises, each as its own step, with the body `{bad`
    - expect: each answers status 400, error `Некоректний JSON`
2. Send the same three requests with `{"pad":"…"}` of 131073 bytes in all
    - expect: each answers status 413, error `Завеликий запит`

### 4. Response headers

**Start:** API · API routes, pages and static files
**File:** `tests/api/api-contract/response-headers.spec.ts`
**Tags:** `@api`, `@api-contract`
**Notes:** "security headers" means `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN` and `Referrer-Policy: same-origin`. "Not cached" means `Cache-Control: private, no-store`, exactly. Pages have another `Cache-Control`: don't check it there.
Playwright follows redirects unless the request sets `maxRedirects: 0`; the controllers don't offer that yet.

#### 4.1. [API-1823] Successful reads are not cached and carry the security headers

**Priority:** P2
**Implemented:** yes
**Setup:** a published course with a chapter and an uploaded file, and a new student enrolled in it, all through the API

**Steps:**

1. Send, each as its own step: as a guest `GET /api/health`, `GET /api/courses`, `GET /api/courses/<courseId>`; as the admin `GET /api/admin/courses`, `GET /api/admin/courses/<courseId>`, `GET /api/admin/courses/<courseId>/chapters/<chapterId>`; as the student `GET /api/courses/<courseId>/chapters/<chapterId>` and the file
    - expect: each answers status 200, not cached, with the security headers

#### 4.2. [API-1824] Responses to changes are not cached and carry the security headers

**Priority:** P2
**Implemented:** yes

**Steps:**

1. As a guest, sign up (201), sign out (200) and sign in again (200), each as its own step
    - expect: each is not cached, with the security headers
2. Each as its own step: the admin creates a draft course (201), publishes it with PATCH (200) and uploads a file to it (201); this student sends `POST …/enroll` (200); the admin deletes the course (200)
    - expect: each is not cached, with the security headers

#### 4.3. [API-1825] Error responses are not cached and carry the security headers

**Priority:** P2
**Implemented:** yes
**Setup:** a published course with one chapter, and a new student who isn't enrolled, through the API

**Steps:**

1. Send, each as its own step: `POST /api/courses` as the admin with `{}` (400); `GET /api/admin/courses` as a guest (401) and as the student (403); `POST /api/courses` with `Origin: http://evil.test` (403); `GET …/chapters/<chapterId>` as the student (403); `GET /api/courses/unknown-<UUID>` (404); `GET /api/nothing` (404); sign-up with the student's e-mail (409); `POST /api/courses` as the admin with a 131073-byte body (413) and with `Content-Type: text/plain` (415)
    - expect: each answers the status in brackets, not cached, with the security headers

#### 4.4. [API-1826] Pages, redirects, static files and the 404 page carry the security headers

**Priority:** P2
**Implemented:** yes

**Steps:**

1. As a guest, without following redirects, send `GET /courses` (200), `GET /courses/demo-playwright` (200), `GET /sign-in` (200), `GET /` (307), `GET /dashboard` (307), `GET /no-such-page` (404) and `GET /code-runner.html` (200), each as its own step
    - expect: each answers the status in brackets, with the security headers
2. Send `GET` for the first `/_next/static/….js` path found in the HTML of `/sign-in`, and `GET /_next/static/nope.js`
    - expect: status 200 and 404, both with the security headers
3. As the admin, send `GET /admin/courses`
    - expect: status 200, with the security headers

#### 4.5. [API-1827] 405 and OPTIONS responses carry the security headers

**Priority:** P3
**Implemented:** yes

**Steps:**

1. As a guest, send `PUT /api/courses`
    - expect: status 405, with the security headers
2. Send `OPTIONS /api/courses`
    - expect: the security headers (the status is not documented: don't check it)

#### 4.6. [API-1830] An API address with a broken escape is rejected

**Priority:** P3
**Implemented:** yes
**Possible bug:** B15: the app answers 500 `Internal Server Error` without the three headers.

**Steps:**

1. As a guest, send `GET /api/courses/%E0%A4%A`, unchanged (the escape is incomplete on purpose)
    - expect: status 400, body `{"error":"Некоректна адреса"}` [Invalid address]
    - expect: the security headers

#### 4.7. [API-1831] A page address with a broken escape is rejected

**Priority:** P3
**Implemented:** yes
**Possible bug:** B15: the app answers 500 `Internal Server Error` without the three headers.

**Steps:**

1. As a guest, send `GET /courses/%E0%A4%A`, unchanged
    - expect: status 400, the page contains `Некоректна адреса`
    - expect: the security headers

### 5. Health check and HEAD

**Start:** API · `GET /api/health`, `HEAD` on every GET route
**File:** `tests/api/api-contract/health-and-head.spec.ts`
**Tags:** `@api`, `@api-contract`
**Notes:** send HEAD without `Origin` (`BaseController.send` adds it to every method but GET).

#### 5.1. [API-1832] The health check answers without a session

**Priority:** P2
**Implemented:** yes

**Steps:**

1. As a guest, send `GET /api/health`
    - expect: status 200, body `{"status":"ok"}`, no `Set-Cookie`
2. Send it with `Cookie: dojo_session=invalid`
    - expect: status 200, the same body

#### 5.2. [API-1833] HEAD answers like GET on every read route, without a body

**Priority:** P2
**Implemented:** yes
**Setup:** a published course with a chapter and an uploaded file, and a new student enrolled in it, all through the API

**Steps:**

1. For each route and sender of API-1823 step 1, each as its own step, send GET and then HEAD without `Origin`
    - expect: GET answers 200
    - expect: HEAD answers 200 with an empty body and the same `Content-Type` and `Content-Disposition`

#### 5.3. [API-1834] HEAD returns the same error code as GET, without a body

**Priority:** P2
**Implemented:** yes
**Setup:** a published course with one chapter, and a new student who isn't enrolled, through the API

**Steps:**

1. Send GET and then HEAD without `Origin`, each pair as its own step: `/api/admin/courses` as a guest (401) and as the student (403); `…/chapters/<chapterId>` as a guest (401) and as the student (403); `/api/courses/unknown-<UUID>` (404); `…/attachments/unknown-<UUID>` as the admin (404); `/api/auth/sign-in` (404)
    - expect: GET and HEAD both answer the status in brackets
    - expect: HEAD has an empty body

### 6. Validation messages

**Start:** API · `POST …/progress`, `POST …/reorder`, `POST /api/courses`
**File:** `tests/api/api-contract/validation-messages.spec.ts`
**Tags:** `@api`, `@api-contract`
**Notes:** only messages that no other area checks. The own course and `C`, `H`, `E` are those of group 1.

#### 6.1. An invalid read mark is rejected and nothing is saved (data-driven)

**Setup:** the own course

**Steps:**

1. As the student, send `GET H`
    - expect: status 200, `read` is falsy
2. Send `POST H/progress` with the body from the table
    - expect: status 400 and the error from the table
3. Send `GET H` again
    - expect: the response is the same as in step 1

| ID       | Priority | Scenario name                  | Body              | Error                                                                                 | Implemented |
| -------- | -------- | ------------------------------ | ----------------- | ------------------------------------------------------------------------------------- | ----------- |
| API-1835 | P2       | A read mark needs `done`       | `{}`              | `Обов’язкове поле: done` [Required field: done]                                       | yes         |
| API-1836 | P2       | `done` as a string is rejected | `{"done":"true"}` | `Потрібне значення true або false: done` [A value of true or false is required: done] | yes         |

#### 6.2. An order with a wrong type of `ids` is rejected and nothing is saved (data-driven)

**Setup:** an own course with two chapters, the first with two quizzes, through the API

**Steps:**

1. As the admin, read the course and the first chapter from `/api/admin/courses/…`
    - expect: status 200, two chapters and two exercises
2. Send the request from the table
    - expect: status 400 and the error from the table
3. Read both again
    - expect: both are the same as in step 1

| ID       | Priority | Scenario name                   | Request                   | Body          | Error                                      | Implemented |
| -------- | -------- | ------------------------------- | ------------------------- | ------------- | ------------------------------------------ | ----------- |
| API-1837 | P3       | Chapter `ids` must be a list    | `POST C/chapters/reorder` | `{"ids":"a"}` | `Потрібен масив: ids` [A list is required] | yes         |
| API-1838 | P3       | An exercise ID must be a string | `POST E/reorder`          | `{"ids":[1]}` | `Потрібен текст: ids.0` [Text is required] | yes         |

#### 6.3. [API-1839] Two invalid fields give one error and nothing is saved

**Priority:** P3
**Implemented:** yes

**Steps:**

1. As the admin, send `POST /api/courses` with `{"title":"a","published":"yes","description":"<unique marker>"}`
    - expect: status 400, a body with only `error`, equal to `Назва — щонайменше 2 символи` [The title needs at least 2 characters] or `Потрібне значення true або false: published`
2. Send `GET /api/admin/courses`
    - expect: status 200, the body doesn't contain the marker

## Findings

### Possible app bugs

All confirmed by the user on 2026-12-28; the docs are updated in app commit `8326533`.

- B15: an address with an incomplete percent escape answers 500 `Internal Server Error` (`text/plain`) without the security headers. `lms.md` §Метод і Content-Type and §Доступ до сторінок: 400 and `Некоректна адреса`. Reproduce: `curl -i "http://127.0.0.1:3106/api/courses/%E0%A4%A"`, `curl -i "http://127.0.0.1:3106/courses/%E0%A4%A"`. API-1830, API-1831.
- B16: `POST …/progress` checks `done` before the session and access. `lms.md` §Метод і Content-Type: access comes before the fields. Reproduce: as a guest, send `{"done":"yes"}`: 400 instead of 401. API-1840, API-1841.
- B17: any `Content-Type` that contains the text `application/json` is accepted. `lms.md` §Метод і Content-Type: the type is exactly `application/json`. Reproduce: as the admin, send `POST /api/courses` with `text/plain; x=application/json` and `{}`: 400 instead of 415. API-1843, API-1844.

### Corrections for `dojo-lms-business-context`

- None. All are in the skill since 2026-12-28.

### Open questions

None. Decided by the user on 2026-12-28, and in `lms.md` since app commit `8326533` unless noted:

- The 308 for a trailing or doubled slash has no security headers and, under `/api/…`, no `no-store`: a documented exception, not tested. API-1828 and API-1829 were planned for it; their IDs stay unused.
- Admin routes check rights before anything in the body (API-1816 to API-1819). `progress`, `homework` and `attempt` check content type, size and JSON, then access, then the fields (API-1820, API-1821, API-1840 to API-1842).
- An unknown route answers the same 404 as an unsupported method (API-1811). Under some admin addresses 401 or 403 comes first, for example for `POST /api/courses/:courseId`: not tested.
- HEAD has the same `Content-Type` and `Content-Disposition` as GET (API-1833).
- Which of two invalid fields is reported first stays open, also in the docs. API-1839 accepts either.
- Not tested and not in the docs: `TRACE /api/health` answers 500; an unknown method such as `FOO` answers 400 with no body and no security headers; `Range: bytes=999999999-` on a static file answers 500 instead of 416.
