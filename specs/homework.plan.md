# Homework Test Plan

## Application Overview

A chapter can have a homework task. An enrolled student answers it on the lesson page, tab `ДЗ` [Homework], with text or a link. The admin reviews the answer in the block `Домашні роботи` [Homework submissions] of the admin course page: returns it for revision with a comment, or accepts it. The statuses are `Очікує перевірки` [Awaiting review], `Потрібне доопрацювання` [Needs revision] and `Зараховано` [Accepted]. A chapter with homework is complete only when the homework is accepted, so a lost answer, an overwritten accepted work or a missing comment stops the student. Tests of other areas already cover who may send or review homework: API-0709 and API-0726 (a guest), API-0735 (a student can't review), API-0752 and API-0767 (a foreign `Origin`), API-0779 (an unenrolled student), API-0785 and API-0794 (another course's chapter or submission). Left to later runs: completion and the progress percent, the chapter and course forms, participants (including the homework of a removed student), and the general handling of broken JSON, content type, body size and network errors.

## Test Scenarios

### 1. Submitting homework in the lesson

**Start:** `/learn/<courseId>/<chapterId>` · new student (`signedInStudent`)
**File:** `tests/e2e/homework/submit.spec.ts`
**Tags:** `@e2e`, `@homework`
**Notes:** each test has its own published course with one published chapter, and the student is enrolled (`createEnrolledLesson`). Unless the setup says otherwise, the chapter has homework with the task `Надішліть посилання на роботу`.

#### 1.1. [E2E-0901] Student submits homework and it awaits review

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Open the lesson and the tab `ДЗ`
    - expect: the task `Надішліть посилання на роботу` is visible
    - expect: the textbox `Відповідь або посилання` [Answer or link] is empty
    - expect: the button `Надіслати роботу` [Submit work] is visible
2. Type `**Жирний** <em>HTML</em> [лінк](https://example.com/a) https://example.com/repo` in the textbox and click `Надіслати роботу`
    - expect: the tab panel shows `Очікує перевірки`
    - expect: the tab panel shows the answer exactly as typed, with its Markdown and HTML characters
    - expect: the tab panel has no link
    - expect: there is no textbox and no button `Надіслати роботу`
3. Reload the page and open the tab `ДЗ`
    - expect: `Очікує перевірки` and the same answer are shown
    - expect: there is no textbox and no button

#### 1.2. [E2E-0902] An outdated page can't replace a pending submission

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open the lesson and the tab `ДЗ`
    - expect: the textbox `Відповідь або посилання` is visible
2. Open the same lesson in a second tab of the browser (`openNewTab`), open `ДЗ` there, type `Перша відповідь` and click `Надіслати роботу`
    - expect: the second tab shows `Очікує перевірки` and `Перша відповідь`
3. In the first tab, type `Відповідь із застарілої сторінки` and click `Надіслати роботу`
    - expect: an alert in `main` contains `Робота вже очікує перевірки` [The work is already awaiting review]
    - expect: the textbox still has `Відповідь із застарілої сторінки`
4. Reload the first tab and open `ДЗ`
    - expect: `Очікує перевірки` and `Перша відповідь` are shown
    - expect: there is no textbox

#### 1.3. [E2E-0903] A chapter with whitespace-only homework has no homework tab

**Priority:** P2
**Implemented:** yes
**Setup:** instead of the homework from the notes, the chapter's `homework` is spaces, a tab and a line break (`" \n\t "`), saved by the admin through the API.

**Steps:**

1. Open the lesson
    - expect: the tab `Конспект` [Notes] is visible and selected
    - expect: there is no tab `ДЗ`
    - expect: there is no textbox `Відповідь або посилання` and no button `Надіслати роботу`

### 2. Reviewing homework

**Start:** `/learn/<courseId>/<chapterId>` · new student (`signedInStudent`)
**File:** `tests/e2e/homework/review.spec.ts`
**Tags:** `@e2e`, `@homework`
**Notes:** each test has its own published course with one published chapter `Перший розділ` with homework, and the student is enrolled. The admin works in a second browser (`openBrowserAs(seededUsers.admin)`) on `/admin/courses/<courseId>`. A submission is a collapsed row `<student name> · <chapter title> · <status>` in `Домашні роботи`: click its text to open it. The student sees a review only after a reload.

#### 2.1. [E2E-0904] Student revises returned homework and submits it again

**Priority:** P1
**Implemented:** yes
**Setup:** the student has sent `Перша відповідь` through the API.

**Steps:**

1. Open the lesson and the tab `ДЗ`
    - expect: `Очікує перевірки` and `Перша відповідь` are shown, with no textbox
2. As the admin, open the course page and the student's row
    - expect: the combobox `Рішення` [Decision] has `На доопрацювання` [For revision] selected
    - expect: the textbox `Коментар` [Comment] is empty
3. Type `Додайте тести` in `Коментар` and click `Зберегти перевірку` [Save review]
    - expect: the status `Збережено` [Saved] is shown
    - expect: the row's text ends with `Потрібне доопрацювання`
4. As the student, reload the lesson and open `ДЗ`
    - expect: `Потрібне доопрацювання` and the comment `Додайте тести` are shown
    - expect: the textbox `Відповідь або посилання` has `Перша відповідь`
    - expect: the button `Надіслати повторно` [Submit again] is visible
5. Replace the answer with `Друга відповідь: додано тести` and click `Надіслати повторно`
    - expect: `Очікує перевірки` and `Друга відповідь: додано тести` are shown
    - expect: `Додайте тести` isn't shown
    - expect: there is no textbox and no button
6. As the admin, reload the course page and open the row
    - expect: the row's text ends with `Очікує перевірки`
    - expect: the answer is `Друга відповідь: додано тести`
    - expect: the textbox `Коментар` is empty

#### 2.2. [E2E-0905] Admin accepts homework and the student can't change it

**Priority:** P1
**Implemented:** yes
**Setup:** the student has sent `Готова відповідь` through the API.

**Steps:**

1. Open the lesson and the tab `ДЗ`
    - expect: `Очікує перевірки` and `Готова відповідь` are shown
2. As the admin, open the course page and the student's row, choose `Зараховано` in `Рішення`, type `Чудова робота` in `Коментар` and click `Зберегти перевірку`
    - expect: the status `Збережено` is shown
    - expect: the row's text ends with `Зараховано`
3. As the student, reload the lesson and open `ДЗ`
    - expect: the tab panel shows `Зараховано`, the comment `Чудова робота` and `✓ Домашнє завдання зараховано` [Homework accepted]
    - expect: the tab panel doesn't show `Готова відповідь`
    - expect: there is no textbox `Відповідь або посилання`
    - expect: there is no button `Надіслати роботу` or `Надіслати повторно`

#### 2.3. [E2E-0909] Student sees the line breaks of the admin's comment

**Priority:** P3
**Implemented:** yes
**Setup:** the student has sent `Перша відповідь`, and the admin has returned it with the comment `Рядок А`, a line break, `Рядок Б`. Both through the API.

**Steps:**

1. Open the lesson and the tab `ДЗ`
    - expect: `Потрібне доопрацювання` is shown
    - expect: the comment is on two lines as the student sees it: `Рядок А`, then `Рядок Б` (the check must fail if the line break is shown as a space)

### 3. Homework list on the admin course page

**Start:** `/admin/courses/<courseId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/homework/admin-list.spec.ts`
**Tags:** `@e2e`, `@homework`
**Notes:** each test has its own published course, created through the API. A submission is a collapsed row `<name> · <chapter title> · <status>` under the heading `Домашні роботи`: click its text to open it. Never assert the order of the rows.

#### 3.1. [E2E-0906] Admin sees every submission with student, chapter, status and answer

**Priority:** P1
**Implemented:** yes
**Setup:** published chapters `Розділ А` and `Розділ Б`, both with homework. Two new students, both enrolled (`studentApi` and a second one through `openApiAs`, registered for cleanup). The first sends `Відповідь **першого** <b>студента</b>` in `Розділ А`; the second sends `Відповідь другого студента` in `Розділ Б`. The admin accepts the second one with the comment `Чудова робота`. All through the API.

**Steps:**

1. Open the admin course page
    - expect: the row `<first name> · Розділ А · Очікує перевірки` is visible
    - expect: the row `<second name> · Розділ Б · Зараховано` is visible
2. Open the first row
    - expect: it shows the first student's e-mail
    - expect: it shows the answer `Відповідь **першого** <b>студента</b>` as plain text
    - expect: the combobox `Рішення` has `На доопрацювання` selected, with the options `На доопрацювання` and `Зараховано`
    - expect: the textbox `Коментар` is empty, and the button `Зберегти перевірку` is visible
3. Open the second row
    - expect: it shows the second student's e-mail and `Відповідь другого студента`
    - expect: the combobox `Рішення` has `Зараховано` selected
    - expect: the textbox `Коментар` has `Чудова робота`

#### 3.2. [E2E-0907] Admin's own homework appears in the list without enrolling the admin

**Priority:** P3
**Implemented:** yes
**Setup:** a published chapter `Перший розділ` with homework. The admin, not enrolled, sends `Відповідь адміністратора` for it through the API.

**Steps:**

1. Open the admin course page
    - expect: the row `Адміністратор · Перший розділ · Очікує перевірки` is visible
    - expect: the heading `Учасники (0)` [Participants] is visible
2. Open the row
    - expect: it shows `admin@dojo.test` (the configured admin e-mail) and `Відповідь адміністратора`

#### 3.3. [E2E-0908] A course without submissions says that there is no work to review

**Priority:** P3
**Implemented:** yes
**Setup:** none beyond the course.

**Steps:**

1. Open the admin course page
    - expect: under `Домашні роботи`, the text `Робіт на перевірку поки немає.` [No work to review yet] is visible

### 4. Submission rules

**Start:** API · `POST /api/courses/:courseId/chapters/:chapterId/homework`
**File:** `tests/api/homework/submit-rules.spec.ts`
**Tags:** `@api`, `@homework`
**Notes:** each test has its own published course with one published chapter and its own new student (`studentApi`), enrolled. Unless the setup says otherwise, the chapter has homework. "The student's submission" is `submission` in `GET /api/courses/:courseId/chapters/:chapterId`, read as the student: `{id, content, status, feedback}` or `null`.

#### 4.1. An invalid answer is rejected (data-driven)

**Steps:**

1. Send the body from the table as the student
    - expect: status 400 and the error from the table
2. Read the student's submission
    - expect: it is `null`

| ID       | Priority | Scenario name                         | Body                                 | Error                                                               | Implemented |
| -------- | -------- | ------------------------------------- | ------------------------------------ | ------------------------------------------------------------------- | ----------- |
| API-0901 | P2       | Answer of 2 characters after trimming | `{"content":"  \n ab \t "}`          | `Додайте відповідь або посилання` [Add an answer or a link]         | yes         |
| API-0902 | P2       | Answer of only whitespace             | `{"content":"     "}`                | `Додайте відповідь або посилання`                                   | yes         |
| API-0903 | P3       | Answer of 10 001 characters           | `content`: `a` repeated 10 001 times | `Не більше 10000 символів: content` [No more than 10000 characters] | yes         |
| API-0904 | P3       | Body without `content`                | `{}`                                 | `Обов’язкове поле: content` [Required field]                        | yes         |
| API-0905 | P3       | `content` that isn't text             | `{"content":123}`                    | `Потрібен текст: content` [Text is required]                        | yes         |

#### 4.2. [API-0906] A chapter with whitespace-only homework takes no submission

**Priority:** P2
**Implemented:** yes
**Setup:** instead of the homework from the notes, the chapter's `homework` is `" \n\t "`, saved by the admin through the API.

**Steps:**

1. Read `GET /api/admin/courses/<courseId>/chapters/<chapterId>` as the admin
    - expect: status 200, `chapter.homework` is `""`
2. Send `{"content":"Відповідь"}` as the student
    - expect: status 400, error `Для цього розділу немає ДЗ` [This chapter has no homework]
3. Read the student's submission
    - expect: it is `null`

#### 4.3. [API-0907] A pending submission can't be replaced

**Priority:** P2
**Implemented:** yes
**Setup:** the student has sent `Перша відповідь`.

**Steps:**

1. Read the student's submission
    - expect: `content` is `Перша відповідь`, `status` is `PENDING`
2. Send `{"content":"Друга відповідь"}`
    - expect: status 409, error `Робота вже очікує перевірки`
3. Send `{"content":"ab"}`
    - expect: status 400, error `Додайте відповідь або посилання`
4. Read the student's submission
    - expect: it equals the one from step 1

#### 4.4. An answer at the length limit is accepted and trimmed (data-driven)

**Steps:**

1. Send the answer from the table as the student
    - expect: status 200, body `{"ok":true}`
2. Read the student's submission
    - expect: `status` is `PENDING` and `content` equals the value from the table

| ID       | Priority | Scenario name                    | Sent `content`                                    | Stored `content`          | Implemented |
| -------- | -------- | -------------------------------- | ------------------------------------------------- | ------------------------- | ----------- |
| API-0908 | P3       | 3 characters between spaces      | `"  abc  "`                                       | `abc`                     | yes         |
| API-0909 | P3       | 10 000 characters between spaces | two spaces, `a` repeated 10 000 times, two spaces | `a` repeated 10 000 times | yes         |

### 5. Review through the API

**Start:** API · `PATCH /api/courses/:courseId/reviews/:submissionId`
**File:** `tests/api/homework/review.spec.ts`
**Tags:** `@api`, `@homework`
**Notes:** each test has its own published course with one published chapter with homework and its own new student (`studentApi`), enrolled, who has sent `Перша відповідь`. No endpoint lists submissions: `<submissionId>` is `submission.id` in `GET /api/courses/:courseId/chapters/:chapterId`, read as the student, and "the submission" below is that object. The admin sends the reviews.

#### 5.1. [API-0910] Student can't replace accepted homework

**Priority:** P1
**Implemented:** yes
**Setup:** the admin has accepted the submission with `{"status":"ACCEPTED","feedback":"Добре"}`.

**Steps:**

1. Read the submission
    - expect: `content` is `Перша відповідь`, `status` is `ACCEPTED`, `feedback` is `Добре`
2. Send `{"content":"Друга відповідь"}` to the homework endpoint as the student
    - expect: status 409, error `Роботу вже зараховано` [The work is already accepted]
3. Read the submission
    - expect: it equals the one from step 1

#### 5.2. [API-0911] Admin returns accepted homework for revision and the student resubmits

**Priority:** P2
**Implemented:** yes
**Setup:** the admin has accepted the submission.

**Steps:**

1. Read the submission
    - expect: `status` is `ACCEPTED`
2. As the admin, send `{"status":"REVISION","feedback":"  Перевірте ще раз  "}`
    - expect: status 200, body `{"ok":true}`
3. Read the submission
    - expect: `status` is `REVISION`, `feedback` is `Перевірте ще раз`, `content` is still `Перша відповідь`
4. Send `{"content":"Друга відповідь"}` to the homework endpoint as the student
    - expect: status 200
5. Read the submission
    - expect: the same `id`, `content` is `Друга відповідь`, `status` is `PENDING`, `feedback` is `""`

#### 5.3. An invalid review is rejected and changes nothing (data-driven)

**Steps:**

1. Read the submission
    - expect: `status` is `PENDING`, `feedback` is `""`
2. As the admin, send the body from the table for the submission
    - expect: status 400 and the error from the table
3. Read the submission
    - expect: it equals the one from step 1

| ID       | Priority | Scenario name                  | Body                                        | Error                                                                                         | Implemented |
| -------- | -------- | ------------------------------ | ------------------------------------------- | --------------------------------------------------------------------------------------------- | ----------- |
| API-0912 | P2       | Revision without a comment     | `{"status":"REVISION"}`                     | `Поясніть, що потрібно доопрацювати` [Explain what needs revision]                            | yes         |
| API-0913 | P2       | Revision with an empty comment | `{"status":"REVISION","feedback":""}`       | `Поясніть, що потрібно доопрацювати`                                                          | yes         |
| API-0914 | P2       | Revision with a blank comment  | `{"status":"REVISION","feedback":"  \n "}`  | `Поясніть, що потрібно доопрацювати`                                                          | yes         |
| API-0915 | P2       | Unknown status                 | `{"status":"PENDING","feedback":"x"}`       | `Потрібне одне зі значень ACCEPTED, REVISION: status` [One of ACCEPTED, REVISION is required] | yes         |
| API-0916 | P3       | Review without a status        | `{"feedback":"x"}`                          | `Обов’язкове поле: status`                                                                    | yes         |
| API-0917 | P3       | Comment that isn't text        | `{"status":"ACCEPTED","feedback":5}`        | `Потрібен текст: feedback`                                                                    | yes         |
| API-0918 | P3       | Comment of 5001 characters     | `status` `REVISION`, `feedback`: `b` × 5001 | `Не більше 5000 символів: feedback`                                                           | yes         |

#### 5.4. [API-0919] A comment of 5000 characters is accepted and trimmed

**Priority:** P3
**Implemented:** yes

**Steps:**

1. As the admin, send `status` `REVISION` with `feedback` of a space, `b` repeated 5000 times and a space
    - expect: status 200, body `{"ok":true}`
2. Read the submission
    - expect: `status` is `REVISION` and `feedback` is `b` repeated 5000 times

#### 5.5. [API-0920] Reviewing an unknown submission is rejected

**Priority:** P3
**Implemented:** yes

**Steps:**

1. As the admin, send `{"status":"ACCEPTED","feedback":""}` to `PATCH /api/courses/<courseId>/reviews/<random UUID>`
    - expect: status 404, error `Роботу не знайдено` [Work not found]
2. Read the student's submission
    - expect: `status` is still `PENDING`

#### 5.6. [API-0921] Admin accepts returned work without a resubmission

**Priority:** P3
**Implemented:** yes
**Setup:** the admin has returned the submission with `{"status":"REVISION","feedback":"Додайте тести"}`.

**Steps:**

1. Read the submission
    - expect: `status` is `REVISION`, `feedback` is `Додайте тести`
2. As the admin, send `{"status":"ACCEPTED"}`, without `feedback`
    - expect: status 200, body `{"ok":true}`
3. Read the submission
    - expect: `status` is `ACCEPTED`, `feedback` is `""`, `content` is still `Перша відповідь`

#### 5.7. [API-0922] A submission survives clearing the chapter's homework

**Priority:** P3
**Implemented:** yes
**Setup:** the admin has accepted the submission with `{"status":"ACCEPTED","feedback":"Добре"}`.

**Steps:**

1. Read the submission
    - expect: `content` is `Перша відповідь`, `status` is `ACCEPTED`, `feedback` is `Добре`
2. As the admin, save the chapter with `homework` `""` and its other fields unchanged (`PATCH /api/courses/:courseId/chapters/:chapterId`)
    - expect: status 200
3. Read `GET /api/admin/courses/<courseId>/chapters/<chapterId>` as the admin
    - expect: `chapter.homework` is `""`
4. As the admin, save the chapter with the homework `Нове завдання`
    - expect: status 200
5. Read the submission
    - expect: it equals the one from step 1

## Findings

### Possible app bugs

- None. The admin's comment lost its line breaks in the student's view; fixed in app commit `4ec85ca` and covered by E2E-0909.

### Corrections for `dojo-lms-business-context`

- None.

### Open questions

- None. Answered by `lms.md` §Перевірка ДЗ and §Порожнє домашнє завдання (app commit `4ec85ca`): what `Домашні роботи` shows and in which order, the preselected decision, the prefilled comment, reviews in any status, a review without `feedback`, what the student sees after a review, and submissions of a chapter whose homework is cleared.

Documented, but not tested, by the user's decision on 2026-12-26: the order of the list (latest change first), and the known limitation that a review from an outdated admin page applies to the answer stored at that moment.
