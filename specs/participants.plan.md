# Participants Test Plan

## Application Overview

The admin manages who takes part in a course, in the block `Учасники (N)` [Participants] of the admin course page: adds a registered user by e-mail, also to a draft course, and revokes access after a confirm. Revoking closes the lessons and files at once, but it isn't a ban: the student can enrol again and finds the read marks, exercise results and homework kept, and the homework can still be reviewed in the meantime. This is the only way to enrol somebody else or to take access away, so a mistake here gives closed content to the wrong people or loses a student's work.

Tests of other areas already cover parts of this. Dismissing the confirm of `Відкликати доступ` [Revoke access] keeps the participant (E2E-1319). The participants block of a course without participants (E2E-0509). Guests, students and requests from a foreign origin can't add or revoke (API-0707, API-0708, API-0733, API-0734, API-0750, API-0751). A student who never enrolled can't open lessons and files (API-0774 to API-0779, E2E-0712, E2E-0713). Self-enrolment (areas `enrolment` and `drafts`), homework review (`homework`) and course completion (`completion`) have no tests with a removed participant.

## Test Scenarios

### 1. Adding a participant on the admin course page

**Start:** `/admin/courses/<courseId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/participants/add-participant.spec.ts`
**Tags:** `@e2e`, `@participants`
**Notes:** the block of participants is the page's `complementary` part: the heading `Учасники (N)`, the field `Email студента` [Student's e-mail], the button `Додати учасника` [Add participant] and one list item per participant with the name, the e-mail and the button `Відкликати доступ`. Each test has its own published course with one published chapter `Перший розділ` with the notes `Конспект курсу`, created through the API.

#### 1.1. [E2E-1401] Admin adds a registered student by e-mail, and the student gets the course

**Priority:** P1
**Implemented:** yes
**Setup:** a new student (`registeredStudent`), not enrolled, who looks at the result in a second browser (`openBrowserAs`).

**Steps:**

1. Open the admin course page
    - expect: the heading `Учасники (0)` is visible, and the block has no list items
2. Fill `Email студента` with the student's e-mail and click `Додати учасника`
    - expect: the heading is `Учасники (1)`
    - expect: the only list item shows the student's name, the student's e-mail and the button `Відкликати доступ`
    - expect: the form shows the status `Збережено` [Saved], and `Email студента` still has the student's e-mail
3. Reload the page
    - expect: the heading is `Учасники (1)`, and the list item shows the student's e-mail
4. As the student, open `/dashboard`
    - expect: the card with the course's title shows `У процесі` [In progress] and `0%`
5. As the student, click `Продовжити →` [Continue] in the card
    - expect: the level 1 heading is `Перший розділ`
    - expect: the text `Конспект курсу` is visible

#### 1.2. An e-mail that can't be added shows an error (data-driven)

**Notes:** the server's 400 and 404 responses are logged as console errors.

**Steps:**

1. Open the admin course page
    - expect: the heading `Учасники (0)` is visible
2. Fill `Email студента` with the value from the table and click `Додати учасника`
    - expect: the block shows the alert with the error from the table
    - expect: the heading is still `Учасники (0)`, and the block has no list items
3. Reload the page
    - expect: the heading is `Учасники (0)`

| ID       | Priority | Scenario name                    | Value                                                             | Error                                                                        | Implemented |
| -------- | -------- | -------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------- |
| E2E-1402 | P2       | Unknown e-mail can't be added    | an e-mail that nobody has registered (`unregisteredStudent`)      | `Користувача з таким email не знайдено` [No user with this e-mail was found] | yes         |
| E2E-1403 | P2       | E-mail without a domain is wrong | `a@b` (valid for the browser, so the form sends it to the server) | `Вкажіть коректний email` [Enter a correct e-mail]                           | yes         |

#### 1.3. [E2E-1404] Adding an existing participant again adds no second entry

**Priority:** P3
**Implemented:** yes
**Setup:** a new student (`registeredStudent`), already added to the course by the admin through the API.
**Notes:** the status `Збережено` shows that the request has finished: without it, the checks after the click would pass at once.

**Steps:**

1. Open the admin course page
    - expect: the heading is `Учасники (1)`, and the list item shows the student's e-mail
2. Fill `Email студента` with the student's e-mail and click `Додати учасника`
    - expect: the status `Збережено` is visible in the block
    - expect: the block has no alert
3. Reload the page
    - expect: the heading is `Учасники (1)`, and the block has one list item

### 2. Revoking access on the admin course page

**Start:** `/admin/courses/<courseId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/participants/revoke-access.spec.ts`
**Tags:** `@e2e`, `@participants`
**Notes:** the block of participants is the page's `complementary` part, with one list item per participant: name, e-mail and the button `Відкликати доступ` [Revoke access]. Each test has its own published course with one published chapter `Перший розділ`, and new students. Setup goes through the API.

#### 2.1. [E2E-1405] Admin revokes access after the confirm, and the course closes for the student

**Priority:** P1
**Implemented:** yes
**Setup:** the chapter has notes. Two new students, both added to the course by the admin. The first one (`registeredStudent`) looks at the result in a second browser (`openBrowserAs`).
**Notes:** the 403 response in step 6 is logged as a console error in the student's browser.

**Steps:**

1. Open the admin course page
    - expect: the heading is `Учасники (2)`, and the list shows both e-mails
2. As the first student, open `/dashboard`
    - expect: the card with the course's title is visible
3. As the student, open `/learn/<courseId>/<chapterId>`
    - expect: the level 1 heading is `Перший розділ`
4. As the admin, click `Відкликати доступ` in the first student's list item and accept the confirm
    - expect: the confirm message is `Відкликати доступ для <email>?` [Revoke access for <email>?]
    - expect: the heading is `Учасники (1)`
    - expect: the first student's e-mail is gone from the list, and the second one's is still there
5. Reload the page
    - expect: the heading is `Учасники (1)`, and only the second student's e-mail is listed
6. As the student, click `Позначити як прочитане` [Mark as read] on the lesson that is still open
    - expect: the alert `Спочатку запишіться на курс` [Enrol in the course first] is visible
    - expect: the URL is still `/learn/<courseId>/<chapterId>`
7. As the student, reload the lesson
    - expect: the URL is `/courses`
8. As the student, open `/dashboard`
    - expect: the text `Ви ще не записані на курси.` [You aren't enrolled in any courses yet] is visible
9. As the student, open `/courses/<courseId>`
    - expect: the button `Записатися на курс` [Enrol in the course] is visible
    - expect: the chapter title `Перший розділ` isn't a link

#### 2.2. [E2E-1406] Admin reviews the homework of a removed student

**Priority:** P2
**Implemented:** yes
**Setup:** the chapter has homework. A new student (`registeredStudent`), enrolled, sends `Робота до відкликання`, and then the admin revokes the access.

**Steps:**

1. Open the admin course page
    - expect: the heading is `Учасники (0)`
    - expect: the block `Домашні роботи` [Homework submissions] has the row `<name> · Перший розділ · Очікує перевірки` [Awaiting review]
2. Expand the row
    - expect: it shows the student's e-mail and `Робота до відкликання`
3. Choose `Зараховано` [Accepted] in `Рішення` [Decision], type `Чудова робота` in `Коментар` [Comment] and click `Зберегти перевірку` [Save the review]
    - expect: the status `Збережено` is visible in the row
    - expect: the row is `<name> · Перший розділ · Зараховано`
4. Reload the page
    - expect: the row is `<name> · Перший розділ · Зараховано`
    - expect: the heading is `Учасники (0)`

### 3. An admin as a participant

**Start:** `/admin/courses/<courseId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/participants/admin-participant.spec.ts`
**Tags:** `@e2e`, `@participants`
**Notes:** each test has its own published course with the published chapter `Перший розділ` and the draft chapter `Чернетка розділу`. It changes only the seeded admin's enrolment in this course. Parallel tests share the admin's dashboard: find the card by the course's title, and never count the cards.

#### 3.1. Admin participant is listed and counted, and revoking keeps the access (data-driven)

**Setup:** the course, then the request from the table as the admin, through the API.

**Steps:**

1. Open the admin course page
    - expect: the heading is `Учасники (1)`
    - expect: the only list item shows `Адміністратор` and `admin@dojo.test`
2. Open `/dashboard`
    - expect: the card with the course's title shows `У процесі` and `0%`
3. Open the admin course page, click `Відкликати доступ` and accept the confirm
    - expect: the confirm message is `Відкликати доступ для admin@dojo.test?`
    - expect: the heading is `Учасники (0)`, and the block has no list items
4. Open `/dashboard`
    - expect: the level 1 heading is `Моє навчання` [My learning]
    - expect: there is no card with the course's title
5. Open `/learn/<courseId>/<chapterId>` of `Перший розділ`
    - expect: the level 1 heading is `Перший розділ`
    - expect: the block `Розділи` has the link `2. Чернетка розділу`

| ID       | Priority | Scenario name                                        | Request in the setup                                            | Implemented |
| -------- | -------- | ---------------------------------------------------- | --------------------------------------------------------------- | ----------- |
| E2E-1407 | P2       | Admin added by e-mail is a participant until revoked | `POST /api/courses/<courseId>/students` with the admin's e-mail | yes         |
| E2E-1408 | P3       | Admin who enrolled is a participant until revoked    | `POST /api/courses/<courseId>/enroll`                           | yes         |

### 4. Enrolling again after a revoke

**Start:** `/courses/<courseId>` · new student (`signedInStudent`)
**File:** `tests/e2e/participants/enrol-again.spec.ts`
**Tags:** `@e2e`, `@participants`

#### 4.1. [E2E-1409] Removed student enrols again and finds the progress on the dashboard

**Priority:** P1
**Implemented:** yes
**Setup:** a published course with the published chapters `Перший` and `Другий`, which have notes. The student is enrolled and marks `Перший` as read, then the admin revokes the access. All through the API.

**Steps:**

1. Open the course page
    - expect: the button `Записатися на курс` [Enrol in the course] is visible
    - expect: the chapter titles aren't links
2. Click `Записатися на курс`
    - expect: the link `Перейти до навчання` [Go to learning] is visible
3. Open `/dashboard`
    - expect: the card with the course's title shows `У процесі`, `Завершено розділів: 1 / 2` [Chapters completed] and `50%`
4. Click `Продовжити →` in the card
    - expect: the level 1 heading is `Другий`
5. Click `1. Перший` in the block `Розділи`
    - expect: the text `✓ Конспект прочитано` [Notes read] is visible

### 5. Revoked access through the API

**Start:** API · `DELETE /api/courses/:courseId/students`
**File:** `tests/api/participants/revoke-access.spec.ts`
**Tags:** `@api`, `@participants`
**Notes:** each test has its own published course with one published chapter and its own new student (`studentApi`), enrolled. The admin revokes with `{"email":"<the student's e-mail>"}`. No endpoint lists participants or submissions: the submission's ID comes from the student's chapter (`getSubmissionId`), which the student can read only before the revoke or after enrolling again.

#### 5.1. [API-1401] Revoking closes the lesson, progress, attempts, homework and files at once

**Priority:** P1
**Implemented:** yes
**Setup:** the chapter has notes, homework and one quiz, and the course has one file.

**Steps:**

1. Read the chapter and download the file as the student
    - expect: status 200 for both
2. Revoke the access as the admin
    - expect: status 200, body `{"ok":true}`
3. As the student, with the same session, read the chapter, mark it as read (`{"done":true}`), answer the quiz (`{"answer":0}`), send homework (`{"content":"Відповідь"}`) and download the file, each as a step of its own
    - expect: status 403, error `Спочатку запишіться на курс` [Enrol in the course first] for each

#### 5.2. Removed participant gets the old work back (data-driven)

**Setup:** the chapter has homework and one quiz with the right answer 0. The student marks the chapter as read, answers the quiz correctly and sends `Робота до відкликання`, then the admin revokes the access.

**Steps:**

1. Read the chapter as the student
    - expect: status 403, error `Спочатку запишіться на курс`
2. Send the request from the table
    - expect: status 200, body `{"ok":true}`
3. Read the chapter as the student
    - expect: status 200, and `read` is `true`
    - expect: the quiz has `passed` 1 and `saved_answer` `"0"`
    - expect: `submission` has the content `Робота до відкликання` and the status `PENDING`

| ID       | Priority | Scenario name                                       | Request                                                                     | Implemented |
| -------- | -------- | --------------------------------------------------- | --------------------------------------------------------------------------- | ----------- |
| API-1402 | P1       | Student who enrols again finds the old work         | `POST /api/courses/<courseId>/enroll` as the student                        | yes         |
| API-1403 | P2       | Student whom the admin adds back finds the old work | `POST /api/courses/<courseId>/students` with the student's e-mail, as admin | yes         |

#### 5.3. [API-1404] Homework of a removed student can be reviewed, and the student sees the result after enrolling again

**Priority:** P2
**Implemented:** yes
**Setup:** the chapter has homework. The student sends `Робота до відкликання`, the test reads the submission's ID, and then the admin revokes the access.

**Steps:**

1. Review the submission as the admin with `{"status":"ACCEPTED","feedback":"Чудова робота"}`
    - expect: status 200, body `{"ok":true}`
2. As the student, read the chapter and send homework (`{"content":"Друга відповідь"}`)
    - expect: status 403, error `Спочатку запишіться на курс` for both
3. Enrol again as the student (`POST /api/courses/<courseId>/enroll`)
    - expect: status 200
4. Read the chapter as the student
    - expect: `submission` has the content `Робота до відкликання`, the status `ACCEPTED` and the feedback `Чудова робота`

### 6. Participant requests through the API

**Start:** API · `POST` and `DELETE /api/courses/:courseId/students`
**File:** `tests/api/participants/roster-endpoint.spec.ts`
**Tags:** `@api`, `@participants`
**Notes:** the admin sends every request to the `students` endpoint (`adminApi`). Each test has its own course and new student.

#### 6.1. [API-1405] Admin adds a student to a draft course, and the student gets it once it's published

**Priority:** P2
**Implemented:** yes
**Setup:** a draft course with one published chapter.

**Steps:**

1. Add the student by e-mail as the admin
    - expect: status 200, body `{"ok":true}`
2. Read the chapter as the student
    - expect: status 404, error `Курс не знайдено` [Course not found]
3. Publish the course as the admin
4. Read the chapter as the student, without enrolling
    - expect: status 200

#### 6.2. A request that can't change the participants is rejected (data-driven)

**Setup:** a published course and a new student (`registeredStudent`). `<email>` is the student's e-mail, `<unknown>` an e-mail that nobody has registered.

**Steps:**

1. Send the request from the table as the admin
    - expect: the status and the error message from the table

| ID       | Priority | Scenario name                                | Method | Course     | Body                                             | Status | Error                                   | Implemented |
| -------- | -------- | -------------------------------------------- | ------ | ---------- | ------------------------------------------------ | ------ | --------------------------------------- | ----------- |
| API-1406 | P2       | Request without an e-mail is rejected        | POST   | own course | `{}`                                             | 400    | `Вкажіть коректний email`               | yes         |
| API-1407 | P2       | Unknown e-mail can't be revoked              | DELETE | own course | `{"email":"<unknown>"}`                          | 404    | `Користувача з таким email не знайдено` | yes         |
| API-1408 | P2       | Nobody can be added to an unknown course     | POST   | unknown ID | `{"email":"<email>"}`                            | 404    | `Курс не знайдено`                      | yes         |
| API-1409 | P2       | Nobody can be revoked in an unknown course   | DELETE | unknown ID | `{"email":"<email>"}`                            | 404    | `Курс не знайдено`                      | yes         |
| API-1410 | P3       | E-mail over 254 characters is an unknown one | POST   | own course | `{"email":"…"}`: 300 × `a`, then `@example.test` | 404    | `Користувача з таким email не знайдено` | yes         |
| API-1412 | P3       | Spaces around the e-mail are rejected        | POST   | own course | `{"email":"  <email>  "}`: 2 spaces on each side | 400    | `Вкажіть коректний email`               | yes         |

#### 6.3. [API-1411] E-mail in another letter case works for adding and revoking

**Priority:** P2
**Implemented:** yes
**Setup:** a published course with one published chapter, and a new student who isn't enrolled.

**Steps:**

1. Add the student as the admin, with the e-mail in upper case
    - expect: status 200, body `{"ok":true}`
2. Read the chapter as the student
    - expect: status 200
3. Revoke the access as the admin, with the e-mail in upper case
    - expect: status 200, body `{"ok":true}`
4. Read the chapter as the student
    - expect: status 403, error `Спочатку запишіться на курс` [Enrol in the course first]

#### 6.4. [API-1413] Revoking access twice is not an error

**Priority:** P3
**Implemented:** yes
**Setup:** a published course with one published chapter, and a new student, enrolled.

**Steps:**

1. Read the chapter as the student
    - expect: status 200
2. Revoke the access as the admin
    - expect: status 200, body `{"ok":true}`
3. Read the chapter as the student
    - expect: status 403, error `Спочатку запишіться на курс`
4. Send the same revoke again as the admin
    - expect: status 200, body `{"ok":true}`
5. Read the chapter as the student
    - expect: status 403, error `Спочатку запишіться на курс`

## Findings

### Possible app bugs

- None.

### Corrections for `dojo-lms-business-context`

- None. What was wrong or missing was changed on 2026-12-27.

### Open questions

All decided by the user on 2026-12-27. The first six are documented in app commit `f0d516d`, `lms.md` §Учасники курсу and §Довжина полів:

- Adding an existing participant again isn't an error and adds no second entry (E2E-1404).
- After a successful add the form shows `Збережено` and keeps the e-mail until a reload (E2E-1401).
- A lesson page that was open before the revoke keeps its content. Actions on it aren't saved and show `Спочатку запишіться на курс`; a reload goes to `/courses` (E2E-1405).
- The letter case of the e-mail doesn't matter for adding and revoking (API-1411).
- Spaces around the e-mail give 400 in the API; in the form the browser trims them (API-1412).
- Revoking access from somebody who isn't a participant, also a second time, isn't an error (API-1413).

Not documented and not tested, by the user's decision on 2026-12-27: what the browser blocks in the form (an empty value or one without `@`), and the order of the participants (by name, by character codes).
