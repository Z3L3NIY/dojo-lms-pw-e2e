# Sign-up Test Plan

## Application Overview

A guest creates a student account on `/sign-up` (or with `POST /api/auth/sign-up`) using a name, an e-mail and a password, is signed in at once and lands on the dashboard. It is the only way into learning for a new person, so it must accept valid data, reject invalid data and duplicate e-mails, never create an admin, and be limited against abuse. Tests of other areas already cover: the way from the sign-up page to the sign-in page (E2E-0202), the redirect of a signed-in user from `/sign-in` (E2E-0208), sign-in with an e-mail in another letter case (API-0201) and a sign-up counting towards the limit that blocks sign-in (API-0203). The `Забагато спроб` message in the form belongs to the sign-in plan.

## Test Scenarios

### 1. Successful sign-up

**Start:** `/sign-up` · guest
**File:** `tests/e2e/sign-up/sign-up.spec.ts`
**Tags:** `@e2e`, `@sign-up`

#### 1.1. [E2E-0104] Sign-up with minimal lengths name (2) and password (8) signs the student in

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Sign up with the shortest name `Ян` and password `Temp123!` and a unique e-mail
    - expect: the URL is `/dashboard`
2. Look at the header
    - expect: the name `Ян`, the button `Вийти` [Sign out] and the link `Моє навчання` [My learning] are visible
    - expect: the links `Увійти` [Sign in], `Зареєструватися` [Sign up] and `Керування курсами` [Course management] are hidden
3. Look at the dashboard greeting
    - expect: it contains `Ян`

### 2. Rejected sign-up

**Start:** `/sign-up` · guest
**File:** `tests/e2e/sign-up/sign-up-errors.spec.ts`
**Tags:** `@e2e`, `@sign-up`
**Notes:** The data not named in a scenario or table is valid and unique. The browser answers a rejected request with a console error (`status of 400` or `status of 409` for `/api/auth/sign-up`), which the test ignores.

#### 2.1. [E2E-0114] User with duplicate email can not be signed up

**Priority:** P1
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`)

**Steps:**

1. Open the sign-up page, enter the name `Another student`, the registered e-mail and the password `Another1234!`, and click `Зареєструватися` in the form
2. Look at the form
    - expect: the alert in the form reads `Цей email уже зареєстровано` [This e-mail is already registered]
3. Reload the page
    - expect: the URL is `/sign-up`
    - expect: the header link `Увійти` is visible
4. Sign in through the API with the registered student's own password
    - expect: status 200

#### 2.2. Browser validation blocks the form (data-driven)

**Steps:**

1. Open the sign-up page, fill the form with the value from the table and click `Зареєструватися` in the form
    - expect: the field from the table is focused and invalid
    - expect: the URL is `/sign-up`
    - expect: no request to `/api/…` was sent

| ID       | Priority | Scenario name                          | Field    | Value          | Implemented |
| -------- | -------- | -------------------------------------- | -------- | -------------- | ----------- |
| E2E-0106 | P2       | Email without @ is blocked             | e-mail   | `not-an-email` | yes         |
| E2E-0107 | P2       | Password under 8 characters is blocked | password | `1234567`      | yes         |
| E2E-0108 | P2       | 1-character name is blocked            | name     | `a`            | yes         |
| E2E-0109 | P2       | Empty name is blocked                  | name     | empty          | yes         |
| E2E-0110 | P2       | Empty email is blocked                 | e-mail   | empty          | yes         |
| E2E-0111 | P2       | Empty password is blocked              | password | empty          | yes         |

#### 2.3. The server's error is shown in the form (data-driven)

**Steps:**

1. Open the sign-up page, fill the form with the value from the table and click `Зареєструватися` in the form
    - expect: the alert in the form has the error from the table
    - expect: the URL is `/sign-up`
    - expect: the fields `Ім’я` [Name] and `Email` still hold the entered values
    - expect: the form button `Зареєструватися` is enabled
2. Reload the page
    - expect: the header link `Увійти` is visible

| ID       | Priority | Scenario name                             | Field  | Value        | Error                                            | Implemented |
| -------- | -------- | ----------------------------------------- | ------ | ------------ | ------------------------------------------------ | ----------- |
| E2E-0115 | P2       | Name of only spaces shows an error        | name   | three spaces | `Вкажіть ім’я` [Enter a name]                    | yes         |
| E2E-0116 | P2       | Email without a top-level domain is shown | e-mail | `a@b`        | `Вкажіть коректний email` [Enter a valid e-mail] | yes         |

#### 2.4. Input over the limit shows an error (data-driven)

**Possible bug:** B2, the form cuts longer input without a message
**Notes:** While the bug exists, the sign-up succeeds with the cut value, so the created user must be registered for cleanup before the first check. The errors are the API's texts, as `lms.md` §Реєстрація says.

**Steps:**

1. Open the sign-up page, fill the form with the value from the table and click `Зареєструватися` in the form
    - expect: the alert in the form has the error from the table
    - expect: the URL is `/sign-up`
2. Reload the page
    - expect: the header link `Увійти` is visible

| ID       | Priority | Scenario name                               | Field    | Value                  | Error                              | Implemented |
| -------- | -------- | ------------------------------------------- | -------- | ---------------------- | ---------------------------------- | ----------- |
| E2E-0133 | P2       | Name over 80 characters shows an error      | name     | 81 × `a`               | `Не більше 80 символів: name`      | yes         |
| E2E-0134 | P2       | Email over 254 characters shows an error    | e-mail   | a valid address of 255 | `Вкажіть коректний email`          | yes         |
| E2E-0135 | P2       | Password over 128 characters shows an error | password | 129 × `p`              | `Не більше 128 символів: password` | yes         |

### 3. Rejected sign-up (API)

**Start:** API · `POST /api/auth/sign-up`
**File:** `tests/api/sign-up/sign-up-errors.spec.ts`
**Tags:** `@api`, `@sign-up`
**Notes:** Every request is sent by a guest. The data not named in a scenario or table is valid and unique. The file's top-level `describe` is `Rejected sign-up`.

#### 3.1. [API-0117] Registered email in another letter case is rejected

**Priority:** P1
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`)

**Steps:**

1. Sign up with the student's e-mail written in upper case and another password
    - expect: status 409, error `Цей email уже зареєстровано`

#### 3.2. Invalid data is rejected (data-driven)

**Steps:**

1. Sign up with the body changed as the table says
    - expect: status 400
    - expect: the body is `{"error": <the error from the table>}`

| ID       | Priority | Scenario name                                  | Changed in the body                    | Error                                                                | Implemented |
| -------- | -------- | ---------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------- | ----------- |
| API-0101 | P2       | Email a@b is rejected                          | `email`: `a@b`                         | `Вкажіть коректний email`                                            | yes         |
| API-0102 | P2       | Name of only spaces is rejected                | `name`: three spaces                   | `Вкажіть ім’я`                                                       | yes         |
| API-0103 | P2       | Password under 8 characters is rejected        | `password`: `1234567`                  | `Пароль — щонайменше 8 символів` [Password of at least 8 characters] | yes         |
| API-0118 | P2       | Name over 80 characters is rejected            | `name`: 81 × `a`                       | `Не більше 80 символів: name` [No more than 80 characters]           | yes         |
| API-0119 | P2       | Email over 254 characters is rejected          | `email`: a valid address of 255        | `Вкажіть коректний email`                                            | yes         |
| API-0120 | P2       | Password over 128 characters is rejected       | `password`: 129 × `p`                  | `Не більше 128 символів: password`                                   | yes         |
| API-0121 | P2       | Name of 1 character between spaces is rejected | `name`: `a` with 2 spaces on each side | `Вкажіть ім’я`                                                       | yes         |
| API-0122 | P2       | Email with spaces around it is rejected        | `email`: a space before and after      | `Вкажіть коректний email`                                            | yes         |
| API-0123 | P2       | Missing name is rejected                       | no `name`                              | `Обов’язкове поле: name` [Required field]                            | yes         |
| API-0124 | P2       | Missing email is rejected                      | no `email`                             | `Вкажіть коректний email`                                            | yes         |
| API-0125 | P2       | Missing password is rejected                   | no `password`                          | `Обов’язкове поле: password`                                         | yes         |
| API-0126 | P3       | Name that isn't a string is rejected           | `name`: `12345` (number)               | `Потрібен текст: name` [Text required]                               | yes         |
| API-0127 | P3       | Email that isn't a string is rejected          | `email`: `12345` (number)              | `Вкажіть коректний email`                                            | yes         |
| API-0128 | P3       | Password that isn't a string is rejected       | `password`: `123456789` (number)       | `Потрібен текст: password`                                           | yes         |

#### 3.3. [API-0129] Sign-up is blocked after 20 sign-in requests with the same email

**Priority:** P2
**Implemented:** yes
**Setup:** a unique e-mail that isn't registered and that nothing else uses
**Notes:** If the sign-up isn't blocked, it creates a user: register it for cleanup before checking the status.

**Steps:**

1. Send 20 `POST /api/auth/sign-in` requests with this e-mail and the password `Wrong1234!`, one after another
    - expect: each answers status 401
2. Sign up with this e-mail and otherwise valid data
    - expect: status 429, error `Забагато спроб. Повторіть через 15 хвилин` [Too many attempts. Try again in 15 minutes]

### 4. Successful sign-up (API)

**Start:** API · `POST /api/auth/sign-up`
**File:** `tests/api/sign-up/sign-up.spec.ts`
**Tags:** `@api`, `@sign-up`
**Notes:** Every request is sent by a guest, with unique data. Each created user is deleted after the test (`cleanup.addUser` with the ID from the response). The file's top-level `describe` is `Successful sign-up`.

#### 4.1. [API-0130] Sign-up creates a student even if the body asks for the admin role

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Sign up with `role`: `ADMIN` added to the body
    - expect: status 201
    - expect: `user.role` is `STUDENT`
2. Send `GET /api/admin/courses` with the session from the sign-up
    - expect: status 403, error `Потрібні права адміністратора` [Administrator rights required]

#### 4.2. [API-0131] Name is trimmed and email is stored in lower case

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Sign up with the name `Planner One` with 2 spaces on each side, and a unique e-mail that has upper-case letters before and after the `@`
    - expect: status 201
    - expect: `user.name` is `Planner One`
    - expect: `user.email` is the sent e-mail in lower case

#### 4.3. [API-0132] Sign-up accepts the maximum lengths of name, email and password

**Priority:** P3
**Implemented:** yes
**Setup:** a unique, lower-case e-mail of exactly 254 characters: a local part of 64 characters that starts with a unique ID, and domain labels of at most 63 characters, ending in `.test`

**Steps:**

1. Sign up with a name of 80 × `a`, this e-mail and a password of 128 × `p`
    - expect: status 201
    - expect: `user.name` and `user.email` are the sent values

### 5. Opening the Sign Up page

**Start:** `/courses` or `/sign-in` · guest
**File:** `tests/e2e/sign-up/sign-up-navigation.spec.ts`
**Tags:** `@e2e`, `@sign-up`

#### 5.1. [E2E-0101] Sign Up page opens by header link

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Open `/courses`
2. Click the header link `Зареєструватися`
    - expect: the URL is `/sign-up`
    - expect: the heading `Створити обліковий запис` [Create an account] and the button `Зареєструватися` in the form are visible

#### 5.2. [E2E-0102] Sign Up page opens by Sign In page link

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Open `/sign-in`
2. Click the link `Створити обліковий запис` on the page
    - expect: the URL is `/sign-up`
    - expect: the heading `Створити обліковий запис` and the button `Зареєструватися` in the form are visible

### 6. Sign Up page for a signed-in user

**Start:** `/sign-up` · new student (`signedInStudent`)
**File:** `tests/e2e/sign-up/sign-up-signed-in.spec.ts`
**Tags:** `@e2e`, `@sign-up`

#### 6.1. [E2E-0105] Signed-in user is redirected from Sign Up to Dashboard

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Open `/sign-up`
    - expect: the URL is `/dashboard`
    - expect: the header shows the student's name

## Findings

### Possible app bugs

- B2 in `known-issues.md`, silent cut in the form (E2E-0133 to E2E-0135). The fields have `maxlength` (name 80, e-mail 254, password 128), so longer input is cut without a message and the sign-up continues with the cut value. Seen for all three fields: the sign-up answers 201 and opens `/dashboard`. An e-mail of 255 characters ending in `.test` creates an account with the address ending in `.tes`. `lms.md` §Реєстрація says that the form doesn't cut long values: it shows the API's error text and creates no account.

### Corrections for `dojo-lms-business-context`

- None.

### Open questions

- None.
