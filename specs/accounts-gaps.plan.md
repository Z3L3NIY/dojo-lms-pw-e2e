# Accounts Gaps and User Deletion Test Plan

## Application Overview

The admin deletes a user with `DELETE /api/users/:userId`, which has no button in the UI. The account goes for good, with all its sessions, enrolments, progress, exercise attempts and homework, so the person is signed out at once and no personal data stays in the admin's lists, while other users lose nothing. This is the new area `user-deletion` (ID block 17xx). The plan also closes the gaps left in sign-in (F-09, F-10): the server's error in the sign-in form, and two rules of the 20-requests limit. The session cookie (F-15) and the invalid session cookie (F-18) have no gap that is worth a scenario.

Already covered elsewhere and not planned again: the browser's checks and the server's validation at sign-in (E2E-0210…0213, E2E-0229, E2E-0230, API-0216…0226, API-0228); the request limit (API-0203, API-0129, API-0215, API-0227, E2E-0214); the session cookie (API-0402…0404); an invalid session cookie (API-0405…0408, E2E-0409); and, for `DELETE /api/users/:userId`, a guest (API-0720), a student (API-0746) and a foreign `Origin` (API-0763). A missing `Origin` isn't tested for this endpoint itself: API-0768…0771 sample the same central check on four others. Not planned by the user's decision: the session's expiry after 7 days, the end of the 15-minute block, the `Secure` flag and the 429 for parallel password checks.

## Test Scenarios

### 1. Sessions and account of a deleted user

**Start:** API · `DELETE /api/users/:userId`
**File:** `tests/api/user-deletion/deleted-account.spec.ts`
**Tags:** `@api`, `@user-deletion`
**Notes:** The admin (`adminApi`) sends the deletion. Every deleted user is a new student of the test (`registeredStudent`, who is already registered for cleanup). Never delete a seeded account.

#### 1.1. [API-1701] Deleting a user ends all of their sessions at once

**Priority:** P1
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`) with two sessions: the one from the sign-up (`studentApi`) and a second one, signed in through the API in another context (`guestApi`)

**Steps:**

1. Enrol in the demo course with each of the two sessions (`POST /api/courses/demo-playwright/enroll`)
    - expect: each answers status 200
2. Delete the student as the admin
    - expect: status 200, body `{"ok":true}`
3. Send the same enrolment request with each of the two sessions
    - expect: each answers status 401, error `Увійдіть до облікового запису` [Sign in to your account]

#### 1.2. [API-1702] A deleted user can't sign in, and deleting them again answers 404

**Priority:** P1
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`)

**Steps:**

1. Sign in with the student's e-mail and password as a guest (`guestApi`)
    - expect: status 200
2. Delete the student as the admin
    - expect: status 200, body `{"ok":true}`
3. Sign in with the same e-mail and password as another guest
    - expect: status 401, error `Неправильний email або пароль` [Wrong e-mail or password]
4. Delete the same user ID again
    - expect: status 404, error `Користувача не знайдено` [User not found]

### 2. Data of a deleted user

**Start:** API · `DELETE /api/users/:userId`
**File:** `tests/api/user-deletion/deleted-data.spec.ts`
**Tags:** `@api`, `@user-deletion`
**Notes:** Each test creates its own published course with one published chapter that has notes, homework and a quiz, plus a JavaScript exercise. A student "with work" has enrolled, marked the chapter as read, answered the quiz right, sent a passed attempt and sent homework. The submission ID comes from the student's own lesson (`getSubmissionId`); no endpoint lists submissions.

#### 2.1. [API-1703] Deleting a user removes their homework

**Priority:** P1
**Implemented:** yes
**Setup:** the course, and a new student (`registeredStudent`) with work

**Steps:**

1. Review the student's submission as the admin (`PATCH /api/courses/:courseId/reviews/:submissionId`, `{"status":"ACCEPTED","feedback":""}`)
    - expect: status 200, body `{"ok":true}`
2. Delete the student, who now has an enrolment, a read mark, attempts and homework
    - expect: status 200, body `{"ok":true}`
3. Send the same review again
    - expect: status 404, error `Роботу не знайдено` [Submission not found]

#### 2.2. [API-1704] Deleting a user keeps another student's account and work

**Priority:** P1
**Implemented:** yes
**Setup:** the course, and two new students with work: the one to delete, and another one (a separate context, registered for cleanup)

**Steps:**

1. Read the other student's lesson (`GET /api/courses/:courseId/chapters/:chapterId`)
    - expect: status 200, `read` is `true`, both exercises have `passed: 1`, and `submission.status` is `PENDING`
2. Delete the first student
    - expect: status 200, body `{"ok":true}`
3. Read the other student's lesson again with the same session
    - expect: status 200, and the body equals the one from step 1
4. Sign in with the other student's e-mail and password as a guest
    - expect: status 200
5. Review the other student's submission as the admin (`ACCEPTED`, empty `feedback`)
    - expect: status 200, body `{"ok":true}`

#### 2.3. [API-1707] A deleted user's email can be registered again, without the old data

**Priority:** P2
**Implemented:** yes
**Setup:** the course, and a new student (`registeredStudent`) with work

**Steps:**

1. Delete the student as the admin
    - expect: status 200, body `{"ok":true}`
2. Sign up as a guest (`guestApi`) with the same name, e-mail and password, and register the new user for cleanup
    - expect: status 201, the same e-mail, and an ID that differs from the deleted user's
3. Read the course's lesson with the new session (`GET /api/courses/:courseId/chapters/:chapterId`)
    - expect: status 403, error `Спочатку запишіться на курс` [Enrol in the course first]
4. Enrol in the course, then read the lesson again
    - expect: status 200, `read` is `false`, both exercises have `passed: 0` and an empty `saved_answer`, and `submission` is `null`

### 3. Rejected deletion

**Start:** API · `DELETE /api/users/:userId`
**File:** `tests/api/user-deletion/rejected-deletion.spec.ts`
**Tags:** `@api`, `@user-deletion`

#### 3.1. [API-1705] Admin can't delete their own account

**Priority:** P2
**Implemented:** yes
**Setup:** the admin's user ID, taken from a sign-in as the seeded admin in a guest context (`guestApi`); send the next requests with that context. This is one of the 20 requests per e-mail in 15 minutes
**Notes:** Risk: the seeded admin is the only admin, and no other can be created. If the app ever stops answering 409, this test deletes the seeded admin, and every later test that needs the admin fails, cleanup included. The database is new at the next run.

**Steps:**

1. Send the deletion of the admin's own ID
    - expect: status 409, error `Ви не можете видалити власний обліковий запис` [You can't delete your own account]
2. Send `GET /api/admin/courses` with the same session
    - expect: status 200, so the account and the session still exist

#### 3.2. [API-1706] Deleting an unknown user answers 404

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Delete the ID `00000000-0000-4000-8000-000000000000` as the admin (`adminApi`)
    - expect: status 404, error `Користувача не знайдено`

### 4. Deleted user on the admin's course page

**Start:** `/admin/courses/<courseId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/user-deletion/admin-course.spec.ts`
**Tags:** `@e2e`, `@user-deletion`
**Notes:** `<courseId>` is the test's own published course, with one published chapter that has homework. The test changes nothing of the admin's account. The deletion is sent with `adminApi`: the UI has no button for it.

#### 4.1. [E2E-1701] A deleted user leaves the course's participants and homework list

**Priority:** P1
**Implemented:** yes
**Setup:** the course, and two new students who enrolled and sent homework through the API, each registered for cleanup

**Steps:**

1. Open the course's admin page
    - expect: the heading `Учасники (2)` [Participants] is visible
    - expect: the participant list has both students' names and e-mails
    - expect: the block `Домашні роботи` [Homework] has a row `<name> · <chapter> · Очікує перевірки` [Awaiting review] for each student
2. Delete the first student through the API and reload the page
    - expect: the heading `Учасники (1)` is visible
    - expect: the participant list has no row with the first student's e-mail
    - expect: no homework row has the first student's name
3. Look at the second student
    - expect: their participant row shows the name and the e-mail
    - expect: their homework row still shows `Очікує перевірки`

### 5. Deleted user's open page

**Start:** `/learn/demo-playwright/<the first chapter of the demo course>` · new student (`signedInStudent`)
**File:** `tests/e2e/user-deletion/open-page.spec.ts`
**Tags:** `@e2e`, `@user-deletion`
**Notes:** An open page doesn't update by itself. The rejected action logs a console error (`status of 401`), which the test ignores. A deleted user's cookie is an invalid one, so `lms.md` §Сесія і cookie applies: API 401, and `/learn/…` redirects to `/sign-in`.

#### 5.1. [E2E-1702] A deleted user's open lesson rejects the next action, and a reload asks to sign in

**Priority:** P2
**Implemented:** yes
**Setup:** the student is enrolled in the demo course through the API

**Steps:**

1. Open the lesson
    - expect: the header shows the student's name and the button `Вийти` [Sign out]
    - expect: the button `Позначити як прочитане` [Mark as read] is visible
2. Delete the student through the API (`adminApi`), then click `Позначити як прочитане`
    - expect: the alert in the main area has the text `Увійдіть до облікового запису`
    - expect: the URL is still the lesson's URL
3. Reload the page
    - expect: the URL is `/sign-in`
    - expect: the heading `Увійти до навчання` [Sign in to learn] is visible
    - expect: the header links `Увійти` [Sign in] and `Зареєструватися` [Sign up] are visible
    - expect: the student's name and the button `Вийти` are hidden

### 6. Rejected sign-in

**Start:** `/sign-in` · guest
**File:** `tests/e2e/sign-in/sign-in-errors.spec.ts`
**Tags:** `@e2e`, `@sign-in`
**Notes:** An existing file, planned in `specs/sign-in.plan.md`: add the test inside its top-level `describe`, `Rejected sign-in`, and leave the other tests as they are. The rejected request logs a console error (`status of 400`), which the test ignores.

#### 6.1. [E2E-0231] The server's error for an email without a top-level domain is shown in the sign-in form

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Open `/sign-in`, enter the e-mail `a@b` and the password `Temp1234!`, and click `Увійти` in the form
    - expect: the alert in the form reads `Вкажіть коректний email` [Enter a valid e-mail]
    - expect: the URL is `/sign-in`
    - expect: the fields `Email` and `Пароль` [Password] still hold the entered values
2. Reload the page
    - expect: the header link `Увійти` is visible

### 7. Rejected sign-in (API)

**Start:** API · `POST /api/auth/sign-in`
**File:** `tests/api/sign-in/sign-in-errors.spec.ts`
**Tags:** `@api`, `@sign-in`
**Notes:** An existing file, planned in `specs/sign-in.plan.md`: add the tests to its `describe`, `Rejected sign-in`. Every request is sent by a guest, one after another. Each test uses up the limit of an e-mail that nothing else uses.

#### 7.1. [API-0229] A successful sign-in counts towards the limit and doesn't reset it

**Priority:** P2
**Implemented:** yes
**Setup:** a registered student (`registeredStudent`); the sign-up is the first counted request with this e-mail

**Steps:**

1. Sign in 9 times with the password `Wrong1234!`
    - expect: each answers status 401
2. Sign in with the correct password
    - expect: status 200
3. Sign in 9 times with the password `Wrong1234!`
    - expect: each answers status 401
4. Sign in with the correct password
    - expect: status 429, error `Забагато спроб. Повторіть через 15 хвилин` [Too many attempts. Try again in 15 minutes]

#### 7.2. Requests rejected before the password check don't count towards the limit (data-driven)

**Setup:** a unique e-mail that isn't registered and that nothing else uses (`unregisteredStudent`)

**Steps:**

1. Send 20 sign-in requests with this e-mail and the password `Wrong1234!`, changed as the table says
    - expect: each answers the status and the error from the table
2. Send the same request unchanged
    - expect: status 401, error `Неправильний email або пароль`

| ID       | Priority | Scenario name                                        | Change                                                   | Status | Error                                                      | Implemented |
| -------- | -------- | ---------------------------------------------------- | -------------------------------------------------------- | ------ | ---------------------------------------------------------- | ----------- |
| API-0230 | P3       | Requests with a foreign Origin don't count           | header `Origin: http://evil.test`                        | 403    | `Неприпустиме джерело запиту` [Invalid request origin]     | yes         |
| API-0231 | P3       | Requests that aren't sent as JSON don't count        | header `Content-Type: text/plain`                        | 415    | `Потрібен application/json` [application/json is required] | yes         |
| API-0232 | P3       | Requests with a body over the size limit don't count | the body also has `padding`: 131072 × `x` (over 128 KiB) | 413    | `Завеликий запит` [Request too large]                      | yes         |

## Findings

The user decided all open questions on 2026-12-27. The app docs describe them since app commit `2565df3` (`lms.md` §Видалення користувача).

### Possible app bugs

- None.

### Corrections for `dojo-lms-business-context`

- Done: `references/api.md` §Accounts no longer marks "403, 413 and 415 don't count towards the limit" as "(docs only)". Observed on 2026-12-27: 20 such requests of each kind, then a sign-in with the same e-mail answered 401, not 429.
- Done: `SKILL.md` §Business rules says that a deleted user's e-mail is free again.

### What can't be observed

- **Progress and exercise attempts of a deleted user:** only the user's own lesson and dashboard show them, and nobody can open those after the deletion. No endpoint or page lists or counts them. A new account with the same e-mail has a new ID, so it would not show left-over rows either. API-1703 only shows that a user who has them can be deleted.
- **Enrolments:** the course's participant list is the only view of another user's enrolment, and it joins them with the users (source). E2E-1701 proves that the user leaves the list and the count, not that the enrolment row is gone.
- **Homework:** observable. The review endpoint looks the submission up without the user, so its 404 (API-1703) shows that the submission itself is gone.
- **Sessions:** a left-over session row would give no access either way. API-1701 proves that the sessions stop working.

### Confirmed as intended

- The e-mail of a deleted user is free again: signing up with it creates a new account with a new ID, without the old enrolments, progress, attempts and homework (API-1707).
- The error texts of the deletion: 404 `Користувача не знайдено` (API-1702, API-1706) and 409 `Ви не можете видалити власний обліковий запис` (API-1705).
