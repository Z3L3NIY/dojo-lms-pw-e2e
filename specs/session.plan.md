# Session Test Plan

## Application Overview

A successful sign-in or sign-up creates a session, held in the cookie `dojo_session`. It keeps a student or admin signed in for 7 days across reloads and tabs, is hidden from scripts, and any cookie that isn't a valid session must be treated as no session, so that nobody can forge one. Tests of other areas already cover: an ended session being rejected (E2E-0301, API-0303), an open second tab after sign-out (E2E-0302), sign-out keeping the user's other session (API-0304), sign-out without a session (API-0305) and the redirect of a guest without a cookie from the dashboard (E2E-0209). Not planned: the `Secure` flag (the test stand uses HTTP) and the expiry after 7 days.

## Test Scenarios

### 1. Session persistence

**Start:** `/dashboard` · new student (`signedInStudent`)
**File:** `tests/e2e/session/session.spec.ts`
**Tags:** `@e2e`, `@session`

#### 1.1. [E2E-0401] Session survives reload and opening new tab

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Open the dashboard
    - expect: the header shows the student's name
2. Reload the page
    - expect: the URL is `/dashboard`
    - expect: the header shows the student's name
3. Open the dashboard in a new tab
    - expect: the URL of the new tab is `/dashboard`
    - expect: the header of the new tab shows the student's name

### 2. Session cookie

**Start:** API · `POST /api/auth/sign-in`, `POST /api/auth/sign-up`
**File:** `tests/api/session/session-cookie.spec.ts`
**Tags:** `@api`, `@session`
**Notes:** Read the attributes from the response's `Set-Cookie` header. Attribute names and values are documented in `lms.md` §Сесія і cookie. Don't check `Secure`.

#### 2.1. [API-0402] Sign-in sets a 7-day session cookie that is HttpOnly and SameSite=Lax

**Priority:** P1
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`)

**Steps:**

1. Sign in with the student's e-mail and password as a guest (`guestApi`)
    - expect: status 200
    - expect: exactly one `Set-Cookie` header, for `dojo_session`, with a non-empty value
2. Check the attributes of the cookie
    - expect: `Max-Age=604800`
    - expect: `Expires` is 604800 seconds after the response's `Date` header, within 5 seconds
    - expect: `Path=/`
    - expect: `HttpOnly`
    - expect: `SameSite=lax`
    - expect: no `Domain` attribute

#### 2.2. [API-0403] Sign-up sets a 7-day session cookie that is HttpOnly and SameSite=Lax

**Priority:** P2
**Implemented:** yes
**Setup:** credentials that nobody has registered (`unregisteredStudent`); register the new user for cleanup

**Steps:**

1. Sign up as a guest (`guestApi`)
    - expect: status 201
    - expect: exactly one `Set-Cookie` header, for `dojo_session`, with a non-empty value
2. Check the attributes of the cookie
    - expect: `Max-Age=604800`
    - expect: `Expires` is 604800 seconds after the response's `Date` header, within 5 seconds
    - expect: `Path=/`
    - expect: `HttpOnly`
    - expect: `SameSite=lax`
    - expect: no `Domain` attribute

#### 2.3. [API-0404] Signed-in requests don't renew the session cookie

**Priority:** P3
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`), and an API context with that student's session (`studentApi`)

**Steps:**

1. Enrol in the demo course with `POST /api/courses/demo-playwright/enroll`
    - expect: status 200
    - expect: no `Set-Cookie` header
2. Send `GET /api/admin/courses`
    - expect: status 403, error `Потрібні права адміністратора` [Admin rights required]
    - expect: no `Set-Cookie` header

### 3. Invalid session cookie

**Start:** API · `POST /api/courses/:courseId/enroll`
**File:** `tests/api/session/invalid-session.spec.ts`
**Tags:** `@api`, `@session`
**Notes:** Send the requests as a guest (`guestApi`) to the demo course, with the header `Cookie: dojo_session=<value>` (the controller's `headers` option).

#### 3.1. [API-0405] A changed session token is rejected

**Priority:** P1
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`); the token is the value of `dojo_session` in the student's session

**Steps:**

1. Send the request with the student's token, its last character replaced by another hexadecimal digit
    - expect: status 401, error `Увійдіть до облікового запису` [Sign in to your account]
2. Send the request with the unchanged token
    - expect: status 200

#### 3.2. A cookie that isn't a session is rejected (data-driven)

**Steps:**

1. Send the request with the cookie value from the table
    - expect: status 401, error `Увійдіть до облікового запису`

| ID       | Priority | Scenario name                  | Cookie value          | Implemented |
| -------- | -------- | ------------------------------ | --------------------- | ----------- |
| API-0406 | P1       | Made-up token is rejected      | 64 × `a`              | yes         |
| API-0407 | P2       | Text in the cookie is rejected | `not-a-session-token` | yes         |
| API-0408 | P3       | Empty cookie is rejected       | empty string          | yes         |

### 4. Invalid session cookie in the browser

**Start:** `/dashboard` · guest, with a registered student (`registeredStudent`)
**File:** `tests/e2e/session/invalid-session.spec.ts`
**Tags:** `@e2e`, `@session`
**Notes:** `lms.md` §Сесія і cookie: an invalid cookie means the same as no session. The app leaves a rejected cookie in the browser until the next sign-in or sign-out, so don't check that it's deleted.

#### 4.1. [E2E-0409] Browser with an invalid session cookie is treated as a guest

**Priority:** P2
**Implemented:** yes
**Setup:** the browser holds a cookie `dojo_session` with the value 64 × `a` for the app's host, path `/`

**Steps:**

1. Open `/dashboard`
    - expect: the request for `/dashboard` carries the cookie `dojo_session` with that value
    - expect: the URL is `/sign-in`
    - expect: the heading `Увійти до навчання` [Sign in to learn] is visible
    - expect: the header links `Увійти` [Sign in] and `Зареєструватися` [Sign up] are visible
    - expect: the header has no button `Вийти` [Sign out] and no link `Моє навчання` [My learning]
2. Open `/courses`
    - expect: the URL is `/courses`
    - expect: the header links `Увійти` and `Зареєструватися` are visible
3. Open `/sign-in`
    - expect: the URL stays `/sign-in`
    - expect: the fields `Email` and `Пароль` [Password] are visible
4. Sign in with the student's e-mail and password, using the button `Увійти` in the form
    - expect: the URL is `/dashboard`
    - expect: the header shows the student's name

## Findings

### Possible app bugs

- None.

### Corrections for `dojo-lms-business-context`

- None.

### Open questions

- None.
