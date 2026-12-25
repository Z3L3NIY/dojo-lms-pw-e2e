# Sign-in Test Plan

## Application Overview

A registered student or admin signs in on `/sign-in` (or with `POST /api/auth/sign-in`) using an e-mail and a password, and lands on the dashboard. It is the way back into learning and course management, so it must accept valid credentials, reject wrong and invalid ones without telling which e-mails are registered, and be limited against password guessing. The plan also includes the guest's redirect from the dashboard (E2E-0209), which belongs to roles and access; the rest of that feature isn't planned here. Tests of other areas already cover: the header link and the sign-in page link to the sign-up page (E2E-0101, E2E-0102), the redirect of a signed-in user from `/sign-up` (E2E-0105), a sign-in after a rejected duplicate sign-up (E2E-0114), sign-up being blocked by the shared request limit (API-0129), sign-out (E2E-0301) and the session after a reload (E2E-0401).

## Test Scenarios

### 1. Successful sign-in

**Start:** `/sign-in` · guest
**File:** `tests/e2e/sign-in/sign-in.spec.ts`
**Tags:** `@e2e`, `@sign-in`

#### 1.1. [E2E-0203] Sign in with valid Admin credentials

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Open `/sign-in`, enter the seeded admin's e-mail and password and click `Увійти` [Sign in] in the form
    - expect: the URL is `/dashboard`
2. Look at the header
    - expect: the name `Адміністратор` [Administrator] is visible
    - expect: the link `Моє навчання` [My learning], the link `Керування курсами` [Course management] and the button `Вийти` [Sign out] are visible

#### 1.2. [E2E-0204] Pre-registered user can sign in

**Priority:** P1
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`)

**Steps:**

1. Open `/sign-in`, enter the student's e-mail and password and click `Увійти` in the form
    - expect: the URL is `/dashboard`
2. Look at the header
    - expect: the student's name, the button `Вийти` and the link `Моє навчання` are visible
    - expect: the links `Увійти`, `Зареєструватися` [Sign up] and `Керування курсами` are hidden
3. Look at the dashboard greeting
    - expect: it contains the student's name

### 2. Rejected sign-in

**Start:** `/sign-in` · guest
**File:** `tests/e2e/sign-in/sign-in-errors.spec.ts`
**Tags:** `@e2e`, `@sign-in`
**Notes:** The data not named in a scenario or table is valid and unique. The browser answers a rejected request with a console error (`status of 400`, `status of 401` or `status of 429` for `/api/auth/sign-in`), which the test ignores.

#### 2.1. [E2E-0206] Sign-in with wrong password is rejected

**Priority:** P1
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`)

**Steps:**

1. Open `/sign-in`, enter the student's e-mail and the password `Wrong1234!`, and click `Увійти` in the form
2. Look at the form
    - expect: the alert in the form reads `Неправильний email або пароль` [Wrong e-mail or password]
3. Reload the page
    - expect: the URL is `/sign-in`
    - expect: the header link `Увійти` is visible

#### 2.2. Browser validation blocks the form (data-driven)

**Steps:**

1. Open `/sign-in`, fill the form with the value from the table and click `Увійти` in the form
    - expect: the field from the table is focused and invalid
    - expect: the URL is `/sign-in`
    - expect: no request to `/api/…` was sent

| ID       | Priority | Scenario name                          | Field    | Value          | Implemented |
| -------- | -------- | -------------------------------------- | -------- | -------------- | ----------- |
| E2E-0210 | P2       | Email without @ is blocked             | e-mail   | `not-an-email` | yes         |
| E2E-0211 | P2       | Password under 8 characters is blocked | password | `1234567`      | yes         |
| E2E-0212 | P2       | Empty email is blocked                 | e-mail   | empty          | yes         |
| E2E-0213 | P2       | Empty password is blocked              | password | empty          | yes         |

#### 2.3. [E2E-0214] Too many attempts are reported in the form

**Priority:** P2
**Implemented:** yes
**Setup:** a unique e-mail that isn't registered and that nothing else uses (`unregisteredStudent`); 20 `POST /api/auth/sign-in` requests with it and the password `Wrong1234!`, sent one after another through the API, each answered with status 401

**Steps:**

1. Open `/sign-in`, enter this e-mail and the password `Wrong1234!`, and click `Увійти` in the form
    - expect: the alert in the form reads `Забагато спроб. Повторіть через 15 хвилин` [Too many attempts. Try again in 15 minutes]
    - expect: the URL is `/sign-in`
    - expect: the fields `Email` and `Пароль` [Password] still hold the entered values
    - expect: the form button `Увійти` is enabled
2. Reload the page
    - expect: the header link `Увійти` is visible

#### 2.4. Input over the limit shows an error (data-driven)

**Possible bug:** B2, the form cuts longer input without a message
**Setup:** a new student with the password 128 × `p`, created through the API
**Notes:** While the bug exists, the form sends the cut value: the password signs the student in, and the e-mail gets `Неправильний email або пароль`. The errors are the API's texts, as `lms.md` §Вхід says.

**Steps:**

1. Open `/sign-in`, enter the e-mail and the password from the table and click `Увійти` in the form
    - expect: the alert in the form has the error from the table
    - expect: the URL is `/sign-in`
2. Reload the page
    - expect: the header link `Увійти` is visible

| ID       | Priority | Scenario name                               | E-mail                 | Password      | Error                                                            | Implemented |
| -------- | -------- | ------------------------------------------- | ---------------------- | ------------- | ---------------------------------------------------------------- | ----------- |
| E2E-0229 | P2       | Password over 128 characters shows an error | the student's          | 129 × `p`     | `Не більше 128 символів: password` [No more than 128 characters] | yes         |
| E2E-0230 | P2       | Email over 254 characters shows an error    | a valid address of 255 | the student's | `Вкажіть коректний email` [Enter a valid e-mail]                 | yes         |

### 3. Opening the Sign In page

**Start:** `/courses`, `/sign-up` or `/dashboard` · guest
**File:** `tests/e2e/sign-in/sign-in-navigation.spec.ts`
**Tags:** `@e2e`, `@sign-in`

#### 3.1. [E2E-0209] Guest is redirected from Dashboard to Sign In

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Open `/dashboard`
    - expect: the URL is `/sign-in`
    - expect: the heading `Увійти до навчання` [Sign in to learn] is visible

#### 3.2. [E2E-0201] Sign-In page opens by link in header

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Open `/courses`
2. Click the header link `Увійти`
    - expect: the URL is `/sign-in`
    - expect: the heading `Увійти до навчання` and the button `Увійти` in the form are visible

#### 3.3. [E2E-0202] Sign-In page opens by Sign Up page link

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Open `/sign-up`
2. Click the link `Уже маєте обліковий запис? Увійти` [Already have an account? Sign in] on the page
    - expect: the URL is `/sign-in`
    - expect: the heading `Увійти до навчання` and the button `Увійти` in the form are visible

### 4. Sign In page for a signed-in user

**Start:** `/sign-in` · new student (`signedInStudent`)
**File:** `tests/e2e/sign-in/sign-in-signed-in.spec.ts`
**Tags:** `@e2e`, `@sign-in`

#### 4.1. [E2E-0208] Signed-in user is redirected from Sign In to Dashboard

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Open `/sign-in`
    - expect: the URL is `/dashboard`
    - expect: the header shows the student's name

### 5. Successful sign-in (API)

**Start:** API · `POST /api/auth/sign-in`
**File:** `tests/api/sign-in/sign-in.spec.ts`
**Tags:** `@api`, `@sign-in`
**Notes:** Every request is sent by a guest. The file's top-level `describe` is `Successful sign-in`.

#### 5.1. [API-0201] User can sign in with uppercase email

**Priority:** P3
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`)

**Steps:**

1. Sign in with the student's e-mail in upper case and the student's password
    - expect: status 200
    - expect: `user.id` is the student's ID

### 6. Rejected sign-in (API)

**Start:** API · `POST /api/auth/sign-in`
**File:** `tests/api/sign-in/sign-in-errors.spec.ts`
**Tags:** `@api`, `@sign-in`
**Notes:** Every request is sent by a guest. The file's top-level `describe` is `Rejected sign-in`. A test that uses up the limit needs its own e-mail, and sends its requests one after another.

#### 6.1. [API-0202] Sign-in with unregistered email gives the same error as a wrong password

**Priority:** P1
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`)

**Steps:**

1. Sign in with an unregistered e-mail (the student's with `new-` before it) and the student's password
    - expect: status 401, the body is `{"error": "Неправильний email або пароль"}`
2. Sign in with the student's e-mail and the password `Wrong1234!`
    - expect: status 401, the body is `{"error": "Неправильний email або пароль"}`

#### 6.2. [API-0203] Sign-in is blocked after 20 requests with the same email, even with the correct password

**Priority:** P2
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`); the sign-up is the first counted request with this e-mail

**Steps:**

1. Sign in 19 times with the password `Wrong1234!`
    - expect: each answers status 401
2. Sign in with the correct password
    - expect: status 429, error `Забагато спроб. Повторіть через 15 хвилин`

#### 6.3. [API-0215] The request limit ignores the letter case of the email

**Priority:** P2
**Implemented:** yes
**Setup:** a unique e-mail that isn't registered and that nothing else uses (`unregisteredStudent`)

**Steps:**

1. Send 20 requests with the password `Wrong1234!`, writing the e-mail in lower case and in upper case by turns
    - expect: each answers status 401
2. Send one more with the first letter of the e-mail in upper case and the rest in lower case
    - expect: status 429, error `Забагато спроб. Повторіть через 15 хвилин`

#### 6.4. Invalid data is rejected (data-driven)

**Steps:**

1. Sign in with a unique e-mail and the password `Temp1234!`, with the body changed as the table says
    - expect: status 400
    - expect: the body is `{"error": <the error from the table>}`

| ID       | Priority | Scenario name                            | Changed in the body               | Error                                                                | Implemented |
| -------- | -------- | ---------------------------------------- | --------------------------------- | -------------------------------------------------------------------- | ----------- |
| API-0216 | P2       | Email without @ is rejected              | `email`: `not-an-email`           | `Вкажіть коректний email` [Enter a valid e-mail]                     | yes         |
| API-0217 | P2       | Email a@b is rejected                    | `email`: `a@b`                    | `Вкажіть коректний email`                                            | yes         |
| API-0218 | P2       | Empty email is rejected                  | `email`: empty string             | `Вкажіть коректний email`                                            | yes         |
| API-0219 | P2       | Password under 8 characters is rejected  | `password`: `1234567`             | `Пароль — щонайменше 8 символів` [Password of at least 8 characters] | yes         |
| API-0220 | P2       | Empty password is rejected               | `password`: empty string          | `Пароль — щонайменше 8 символів`                                     | yes         |
| API-0221 | P2       | Missing email is rejected                | no `email`                        | `Вкажіть коректний email`                                            | yes         |
| API-0222 | P2       | Missing password is rejected             | no `password`                     | `Обов’язкове поле: password` [Required field]                        | yes         |
| API-0223 | P3       | Email with spaces around it is rejected  | `email`: a space before and after | `Вкажіть коректний email`                                            | yes         |
| API-0224 | P3       | Email over 254 characters is rejected    | `email`: a valid address of 255   | `Вкажіть коректний email`                                            | yes         |
| API-0225 | P3       | Password over 128 characters is rejected | `password`: 129 × `p`             | `Не більше 128 символів: password` [No more than 128 characters]     | yes         |
| API-0226 | P3       | Password that isn't a string is rejected | `password`: `123456789` (number)  | `Потрібен текст: password` [Text required]                           | yes         |
| API-0228 | P3       | Email that isn't a string is rejected    | `email`: `12345` (number)         | `Вкажіть коректний email`                                            | yes         |

#### 6.5. [API-0227] Requests with invalid data don't count towards the limit

**Priority:** P3
**Implemented:** yes
**Setup:** a unique e-mail that isn't registered and that nothing else uses (`unregisteredStudent`)

**Steps:**

1. Send 20 requests with this e-mail and the password `1234567`
    - expect: each answers status 400
2. Sign in with this e-mail and the password `Wrong1234!`
    - expect: status 401, error `Неправильний email або пароль`

## Findings

### Possible app bugs

- B2 in `known-issues.md`, silent cut in the form (E2E-0229, E2E-0230). The fields have `maxlength` (e-mail 254, password 128), so longer input is cut without a message and the form sends the cut value. A student whose password is 128 × `p` signs in with 129 × `p` (200, `/dashboard`). An e-mail of 255 characters gives 401 and `Неправильний email або пароль`. `lms.md` §Вхід says that the form doesn't cut long values: it shows the API's error text and signs nobody in.

### Corrections for `dojo-lms-business-context`

- None.

### Open questions

- None.
