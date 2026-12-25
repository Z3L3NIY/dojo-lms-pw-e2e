# Sign-out Test Plan

## Application Overview

A signed-in user signs out with the header button `Вийти` [Sign out] (or `POST /api/auth/sign-out`), which deletes the current session on the server and the cookie in the browser. It protects a shared computer, so the old session must stop working, while the user's sessions in other browsers stay. Tests of other areas already cover: the session surviving a reload and a new tab (E2E-0401) and the guest's redirect from the dashboard (E2E-0209). Not planned: Back to an `/admin/…` page after sign-out. Only the seeded admin can open these pages, and tests of this plan never sign out of a seeded account's session. The pages use the same sign-in check as the dashboard and lessons (`signedIn` in `src/app/_auth.ts`).

## Test Scenarios

### 1. Signing out

**Start:** `/dashboard` · new student (`signedInStudent`)
**File:** `tests/e2e/sign-out/sign-out.spec.ts`
**Tags:** `@e2e`, `@sign-out`
**Notes:** A second tab is in the same browser and shares the session (`openNewTab`). A rejected request logs a console error (`status of 401`), which the test that provokes it ignores. The rules for other tabs and for Back are in `lms.md` §Сесія і cookie.

#### 1.1. [E2E-0301] User can sign out

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Open the dashboard
    - expect: the header shows the student's name
2. Sign out with the header button `Вийти`
    - expect: the URL is `/sign-in`
    - expect: the heading `Увійти до навчання` [Sign in to learn] is visible
3. Look at the header
    - expect: the links `Увійти` [Sign in] and `Зареєструватися` [Sign up] are visible
    - expect: the student's name, the button `Вийти` and the link `Моє навчання` [My learning] are hidden
4. Open `/dashboard` in another browser that holds the session from before the sign-out
    - expect: the URL is `/sign-in`

#### 1.2. [E2E-0302] Action in a second tab after sign-out asks the user to sign in

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open `/dashboard`
    - expect: the header shows the student's name
2. Open `/courses/demo-playwright` in a second tab
    - expect: the button `Записатися на курс` [Enrol in the course] is visible
3. In the first tab, click the header button `Вийти`
    - expect: the URL of the first tab is `/sign-in`
4. Look at the second tab
    - expect: the header still shows the student's name and the button `Вийти`
5. In the second tab, click `Записатися на курс`
    - expect: the alert in the main area has the text `Увійдіть до облікового запису` [Sign in to your account]
    - expect: the URL of the second tab is still `/courses/demo-playwright`
    - expect: the button `Записатися на курс` is visible and enabled
6. Reload the second tab
    - expect: the URL is still `/courses/demo-playwright`
    - expect: the header links `Увійти` [Sign in] and `Зареєструватися` [Sign up] are visible
    - expect: the student's name and the button `Вийти` are hidden

#### 1.3. [E2E-0306] Going back after sign-out doesn't reopen the dashboard

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open `/dashboard`
    - expect: the header shows the student's name
2. Click the header button `Вийти`
    - expect: the URL is `/sign-in`
3. Hold back the answers to `/dashboard` requests (`page.route`) and go back in the browser
    - expect: the URL is `/dashboard`
    - expect: the student's name, the button `Вийти` and the heading `Моє навчання` [My learning] are hidden
4. Let the held request continue
    - expect: the URL is `/sign-in`
    - expect: the heading `Увійти до навчання` [Sign in to learn] is visible
    - expect: the header link `Увійти` [Sign in] is visible
    - expect: the student's name and the button `Вийти` are hidden

#### 1.4. [E2E-0307] Going back after sign-out doesn't reopen a lesson

**Priority:** P3
**Implemented:** yes
**Setup:** the student is enrolled in the demo course `demo-playwright` through the API

**Steps:**

1. Open `/dashboard` and click `Продовжити →` [Continue] on the course card
    - expect: the URL starts with `/learn/demo-playwright/`
    - expect: the heading `Тестування та перша перевірка` [Testing and the first check] is visible
    - expect: the header shows the student's name
2. Click the header button `Вийти`
    - expect: the URL is `/sign-in`
3. Hold back the answers to `/learn/…` requests (`page.route`) and go back in the browser
    - expect: the URL is the lesson's URL
    - expect: the student's name, the button `Вийти` and the heading `Тестування та перша перевірка` are hidden
4. Let the held request continue
    - expect: the URL is `/sign-in`
    - expect: the heading `Увійти до навчання` [Sign in to learn] is visible
    - expect: the header link `Увійти` [Sign in] is visible
    - expect: the student's name and the button `Вийти` are hidden

### 2. Signing out (API)

**Start:** API · `POST /api/auth/sign-out`
**File:** `tests/api/sign-out/sign-out.spec.ts`
**Tags:** `@api`, `@sign-out`
**Notes:** To see whether a session works, send `DELETE /api/users/unknown-user` with it (`deleteUserRequest`): a student's session gets 403 `Потрібні права адміністратора` [Admin rights required], an ended one 401 `Увійдіть до облікового запису` [Sign in to your account]. It changes nothing. Sign-out removes the cookie from the context that sends it, so keep a second context with a copy of the session (`openApiAs(registeredStudent)`).

#### 2.1. [API-0303] Sign-out ends the session on the server and removes the cookie

**Priority:** P1
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`), and two API contexts with that student's session

**Steps:**

1. Check the session with the second context
    - expect: status 403, error `Потрібні права адміністратора`
2. Sign out with the first context
    - expect: status 200, body `{"ok":true}`
    - expect: the `Set-Cookie` header sets `dojo_session` to an empty value with an expiry date in the past
3. Check the old session with the second context, which still sends the cookie
    - expect: status 401, error `Увійдіть до облікового запису`

#### 2.2. [API-0304] Signing out of one session keeps the user's other session

**Priority:** P2
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`), an API context with the session from the sign-up, and another context that signs the same student in through the API

**Steps:**

1. Check both sessions
    - expect: each answers status 403, error `Потрібні права адміністратора`
2. Sign out with the session from the sign-up
    - expect: status 200, body `{"ok":true}`
3. Check the session from the sign-in
    - expect: status 403, error `Потрібні права адміністратора`

#### 2.3. [API-0305] Sign-out without a session succeeds

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Send the sign-out request as a guest
    - expect: status 200, body `{"ok":true}`

## Findings

### Possible app bugs

- None.

### Corrections for `dojo-lms-business-context`

- None.

### Open questions

- None.
