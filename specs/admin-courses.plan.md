# Admin Courses Test Plan

## Application Overview

The admin manages courses in course management: sees all of them, drafts too, creates one, changes it, publishes and unpublishes it, and deletes it with everything in it. The JSON API does the same for an admin client. Without this no content reaches students, and a mistake here publishes unfinished content or removes the wrong data.

Tests of other areas already cover parts of this. Creating a course with a title only, with and without the tick `Опубліковано` [Published], and the badges `Чернетка` [Draft] and `Опубліковано` in the course list (E2E-1106, E2E-1107). Guests and students are turned away from the admin pages and the admin API (E2E-0701 to E2E-0705, E2E-0708 to E2E-0711, API-0701 to API-0706, API-0727 to API-0732), and course requests need the app's `Origin` (API-0747 to API-0749, API-0768, API-0769). What unpublishing and publishing do to enrolled students, the catalog and enrolment (E2E-1101, E2E-1103, E2E-1104, API-1101 to API-1108). The course catalog itself is planned later.

## Test Scenarios

### 1. The admin's course list

**Start:** `/admin/courses` · seeded admin (`signedInAs`)
**File:** `tests/e2e/admin-courses/course-list.spec.ts`
**Tags:** `@e2e`, `@admin-courses`
**Notes:** the list is under the heading `Усі курси` [All courses] and also holds other tests' courses: find your own by its unique title.

#### 1.1. [E2E-0501] The list shows drafts and published courses, newest first, and links to their admin pages

**Priority:** P2
**Implemented:** yes
**Setup:** a published course and then a draft course, each with a unique title, created by the admin through the API in this order, one after the other.

**Steps:**

1. Open `/admin/courses`
    - expect: the heading `Усі курси` is visible
    - expect: a link named with the draft course's title and a link named with the published course's title are visible
    - expect: the draft course, created last, is above the published one (other tests' courses may be between them)
2. Click the draft course's link
    - expect: the URL is `/admin/courses/<draftCourseId>`
    - expect: the level 1 heading is the draft course's title
3. Open `/admin/courses` and click the published course's link
    - expect: the URL is `/admin/courses/<publishedCourseId>`
    - expect: the level 1 heading is the published course's title

### 2. Creating a course

**Start:** `/admin/courses` · seeded admin (`signedInAs`)
**File:** `tests/e2e/admin-courses/create-course.spec.ts`
**Tags:** `@e2e`, `@admin-courses`
**Notes:** the form is under the heading `Новий курс` [New course]. Register a created course for cleanup right after it's created.

#### 2.1. [E2E-0502] Admin creates a course with all fields and lands on its page

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Open `/admin/courses`
    - expect: the level 1 heading is `Керування курсами` [Course management]
2. Fill `Назва курсу` [Course title] with a unique title, `Опис курсу (Markdown)` [Course description] with `## Підзаголовок`, an empty line and `Рядок **жирний**.`, `Категорія` [Category] with a unique category, tick `Опубліковано`, and click `Створити курс` [Create course]
    - expect: the URL is `/admin/courses/<courseId>` and the level 1 heading is the title
3. Reload the page
    - expect: the fields under `Налаштування курсу` [Course settings] hold the title, the description with its line breaks and the category, and `Опубліковано` is checked
4. Open `/courses/<courseId>`
    - expect: the level 1 heading is the title
    - expect: the text `// <category>` is visible
    - expect: the description has the level 2 heading `Підзаголовок` and `жирний` in bold

#### 2.2. [E2E-0503] A title that the server rejects keeps the form filled

**Priority:** P2
**Implemented:** yes
**Notes:** the title is the letter `a` with one space on each side: 3 characters pass the browser's `minlength` of 2, and the server trims them to one. Without the spaces the browser blocks the form. The 400 response is logged as a console error.

**Steps:**

1. Open `/admin/courses`
    - expect: the form under `Новий курс` has no alert
2. Fill `Назва курсу` with `a` with one space on each side, `Опис курсу (Markdown)` with `Опис, що залишається`, `Категорія` with `Категорія, що залишається`, and click `Створити курс`
    - expect: the form shows the alert `Назва — щонайменше 2 символи` [The title needs at least 2 characters]
    - expect: the URL is still `/admin/courses`
    - expect: the three fields keep the typed values
    - expect: the button `Створити курс` is enabled

#### 2.3. Input over the limit shows an error (data-driven)

**Possible bug:** B6, the course form cuts longer input without a message
**Notes:** While the bug exists, the form creates a course with the cut value, so the created course must be registered for cleanup before the first check. The errors are the API's texts, as `lms.md` §Керування курсами says. The 400 response is logged as a console error once the bug is fixed.

**Steps:**

1. Open `/admin/courses`, fill the form with a unique title and the value from the table, and click `Створити курс`
    - expect: the form shows the alert with the error from the table
    - expect: the URL is still `/admin/courses`

| ID       | Priority | Scenario name                                    | Field                   | Value                                     | Error                                   | Implemented |
| -------- | -------- | ------------------------------------------------ | ----------------------- | ----------------------------------------- | --------------------------------------- | ----------- |
| E2E-0510 | P2       | Title over 180 characters shows an error         | `Назва курсу`           | a unique title padded to 181 characters   | `Не більше 180 символів: title`         | yes         |
| E2E-0511 | P2       | Description over 10000 characters shows an error | `Опис курсу (Markdown)` | 10001 × `a`                               | `Не більше 10000 символів: description` | yes         |
| E2E-0512 | P2       | Category over 80 characters shows an error       | `Категорія`             | a unique category padded to 81 characters | `Не більше 80 символів: category`       | yes         |

### 3. Course settings

**Start:** `/admin/courses/<courseId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/admin-courses/course-settings.spec.ts`
**Tags:** `@e2e`, `@admin-courses`
**Notes:** each test has its own course without chapters, with a description and a unique category, created through the API. The settings form is under `Налаштування курсу`; the collapsed `Новий розділ` [New chapter] has another checkbox `Опубліковано`. The link `Переглянути курс` [View course] leads to the public page. A draft's public page answers 404, which is logged as a console error.

#### 3.1. The settings form publishes and unpublishes a course (data-driven)

**Setup:** the course is published or a draft, as the column `State before` says (checked: published).

**Steps:**

1. Open the admin course page
    - expect: the checkbox `Опубліковано` has the state before
    - expect: the number of links `Переглянути курс` is the number before
2. Set the checkbox `Опубліковано` to the state after and click `Зберегти курс` [Save course]
    - expect: the status `Збережено` [Saved] is visible
    - expect: the number of links `Переглянути курс` is the number after
3. Reload the page
    - expect: the checkbox `Опубліковано` has the state after
4. Open `/courses/<courseId>`
    - expect: the level 1 heading is the one from the table
5. Open `/admin/courses`
    - expect: the course's list item has the badge from the table

| ID       | Priority | Scenario name              | State before | Links before | State after | Links after | Public page heading                     | Badge          | Implemented |
| -------- | -------- | -------------------------- | ------------ | ------------ | ----------- | ----------- | --------------------------------------- | -------------- | ----------- |
| E2E-0504 | P1       | Admin publishes a course   | unchecked    | 0            | checked     | 1           | the course's title                      | `Опубліковано` | yes         |
| E2E-0505 | P1       | Admin unpublishes a course | checked      | 1            | unchecked   | 0           | `Сторінку не знайдено` [Page not found] | `Чернетка`     | yes         |

#### 3.2. [E2E-0506] Admin edits a published course, and it stays published

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open the admin course page
    - expect: the fields hold the course's title, description and category, and `Опубліковано` is checked
2. Replace `Назва курсу`, `Опис курсу (Markdown)` and `Категорія` with new unique values and click `Зберегти курс`, without touching the checkbox
    - expect: the status `Збережено` is visible
    - expect: the level 1 heading is the new title
3. Reload the page
    - expect: the fields hold the new values and `Опубліковано` is checked
4. Open `/courses/<courseId>`
    - expect: the level 1 heading is the new title
    - expect: the text `// <new category>` and the new description are visible

### 4. Deleting a course

**Start:** `/admin/courses` · seeded admin (`signedInAs`)
**File:** `tests/e2e/admin-courses/delete-course.spec.ts`
**Tags:** `@e2e`, `@admin-courses`
**Notes:** each test has its own published course with a unique title, created through the API. The button `Видалити курс` [Delete course] on the admin course page asks through a native confirm with the text `Видалити курс і всі його дані?` [Delete the course and all its data?].

#### 4.1. [E2E-0507] Admin deletes a course after accepting the confirm

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Open `/admin/courses`
    - expect: the link with the course's title is visible
2. Click the link, then click `Видалити курс` and accept the confirm
    - expect: the confirm's message is `Видалити курс і всі його дані?`
    - expect: the URL is `/admin/courses`
    - expect: there is no link with the course's title
3. Open `/admin/courses/<courseId>`
    - expect: the level 1 heading is `Сторінку не знайдено`

#### 4.2. [E2E-0508] Dismissing the confirm keeps the course

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open `/admin/courses`
    - expect: the link with the course's title is visible
2. Click the link, then click `Видалити курс` and dismiss the confirm
    - expect: the confirm's message is `Видалити курс і всі його дані?`
    - expect: the URL is still `/admin/courses/<courseId>`
3. Reload the page
    - expect: the level 1 heading is the course's title
4. Open `/admin/courses`
    - expect: the link with the course's title is visible

### 5. A new course's admin page

**Start:** `/admin/courses/<courseId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/admin-courses/new-course-page.spec.ts`
**Tags:** `@e2e`, `@admin-courses`
**Notes:** the blocks of the page have headings but no `region` role.

#### 5.1. [E2E-0509] The admin page of a course without content shows empty blocks and their forms

**Priority:** P3
**Implemented:** yes
**Setup:** a draft course, created by the admin through the API, with no chapters, files, homework or participants.

**Steps:**

1. Open the admin course page
    - expect: the level 1 heading is the course's title
    - expect: the block with the heading `Розділи` [Chapters] has no list items and has the collapsed `Новий розділ`
    - expect: the block with the heading `Матеріали курсу` [Course materials] has no list items and no button `Видалити файл` [Delete file], and has the field `Файл до 5 MB` [File up to 5 MB] and the button `Додати файл` [Add file]
    - expect: the block with the heading `Домашні роботи` [Homework submissions] has the text `Робіт на перевірку поки немає.` [No work to review yet.]
    - expect: the heading `Учасники (0)` [Participants] is visible, with the field `Email студента` [Student's e-mail] and the button `Додати учасника` [Add participant], and there is no button `Відкликати доступ` [Revoke access]
    - expect: there is no link `Переглянути курс`
    - expect: there is no alert inside `main`

### 6. Replacing a course with PATCH

**Start:** API · `PATCH /api/courses/:courseId`
**File:** `tests/api/admin-courses/course-update.spec.ts`
**Tags:** `@api`, `@admin-courses`

#### 6.1. [API-0501] A PATCH with only the title resets the other fields and unpublishes the course

**Priority:** P2
**Implemented:** yes
**Setup:** a published course with a description and a unique category, created by the admin through the API.

**Steps:**

1. Read `GET /api/admin/courses/<courseId>` as the admin
    - expect: status 200, `course` has the description, the category and `published: 1`
2. As the admin, send `PATCH /api/courses/<courseId>` with `{"title":"<new unique title>"}`
    - expect: status 200, body `{"id":"<courseId>"}`
3. Read `GET /api/admin/courses/<courseId>`
    - expect: status 200, `course` has the new title, `description: ""`, `category: ""` and `published: 0`
4. Send `GET /api/courses/<courseId>`
    - expect: status 404, error `Курс не знайдено` [Course not found]

### 7. Deleting a course through the API

**Start:** API · `DELETE /api/courses/:courseId`
**File:** `tests/api/admin-courses/course-delete.spec.ts`
**Tags:** `@api`, `@admin-courses`

#### 7.1. [API-0502] Deleting a course removes its chapters, files and students' work, and nothing of another course

**Priority:** P1
**Implemented:** yes
**Setup:** two published courses A and B, created by the admin through the API, each with: a published chapter with homework; a quiz (`quizExercise`, answer `1`); a file `material.txt` with the content `material`. A new student enrols in both and, in each, marks the chapter as read, answers the quiz with `1` and sends the homework `Відповідь студента`. `<submissionId>` is `submission.id` of A in the student's lesson response.

**Steps:**

1. As the student, read A's lesson and download A's file
    - expect: status 200 for both, `read` is `true`, the quiz has `passed: 1`, `submission.status` is `PENDING`, the file's content is `material`
2. As the admin, send `DELETE /api/courses/<A>`
    - expect: status 200, body `{"ok":true}`
3. As the admin, read `GET /api/admin/courses/<A>`, `GET /api/admin/courses/<A>/chapters/<chapterA>` and `GET /api/admin/courses`
    - expect: status 404, error `Курс не знайдено` for the first two
    - expect: the list has B's ID and not A's ID
4. As the student, send `GET /api/courses/<A>`, read A's lesson, download A's file and send `POST …/chapters/<chapterA>/progress` with `{"done":true}`
    - expect: status 404, error `Курс не знайдено` for each
5. As the admin, send `PATCH /api/courses/<A>/reviews/<submissionId>` with `{"status":"ACCEPTED","feedback":""}`
    - expect: status 404, error `Роботу не знайдено` [Submission not found]
6. As the student, read B's lesson and download B's file
    - expect: status 200 for both, `read` is `true`, the quiz has `passed: 1`, `submission.status` is `PENDING`, the file's content is `material`
7. As the admin, send `DELETE /api/courses/<A>` again
    - expect: status 404, error `Курс не знайдено`

### 8. Course field validation

**Start:** API · `POST /api/courses`, `PATCH /api/courses/:courseId`
**File:** `tests/api/admin-courses/course-validation.spec.ts`
**Tags:** `@api`, `@admin-courses`
**Notes:** the sender is the admin. `<marker>` is a unique value of the test, at most 40 characters. The base body is `{"title":"QA <marker>","description":"<marker>","category":"<marker>","published":true}`; each row changes one thing in it.

#### 8.1. An invalid course is rejected and nothing is saved (data-driven)

**Setup:** an own draft course, created through the API.

**Steps:**

1. Read `GET /api/admin/courses/<courseId>`
    - expect: status 200
2. Send `POST /api/courses` with the row's body
    - expect: status 400 and the error from the table
3. Send `PATCH /api/courses/<courseId>` with the same body
    - expect: status 400 and the error from the table
4. Read `GET /api/admin/courses/<courseId>` and `GET /api/admin/courses`
    - expect: the course is the same as in step 1
    - expect: the list contains `<marker>` nowhere

| ID       | Priority | Scenario name                              | Change to the base body                 | Error                                              | Implemented |
| -------- | -------- | ------------------------------------------ | --------------------------------------- | -------------------------------------------------- | ----------- |
| API-0503 | P2       | A course needs a title                     | no `title`                              | `Обов’язкове поле: title`                          | yes         |
| API-0504 | P2       | A title of 1 character is rejected         | `title`: `a`                            | `Назва — щонайменше 2 символи`                     | yes         |
| API-0505 | P2       | Spaces around the title don't count        | `title`: `a` with 3 spaces on each side | `Назва — щонайменше 2 символи`                     | yes         |
| API-0506 | P2       | A title over 180 characters is rejected    | `title`: 181 characters                 | `Не більше 180 символів: title`                    | yes         |
| API-0507 | P2       | A description over 10000 is rejected       | `description`: 10001 characters         | `Не більше 10000 символів: description`            | yes         |
| API-0508 | P2       | A category over 80 characters is rejected  | `category`: `<marker>` padded to 81     | `Не більше 80 символів: category`                  | yes         |
| API-0509 | P2       | A title that isn't a string is rejected    | `title`: `5`                            | `Потрібен текст: title`                            | yes         |
| API-0510 | P2       | A description of `null` is rejected        | `description`: `null`                   | `Потрібен текст: description`                      | yes         |
| API-0511 | P2       | A category that isn't a string is rejected | `category`: `7`                         | `Потрібен текст: category`                         | yes         |
| API-0512 | P2       | `published` must be a boolean              | `published`: `"true"`                   | `Потрібне значення true або false: published`      | yes         |
| API-0513 | P2       | A body that isn't an object is rejected    | the whole base body inside a JSON array | `Потрібен JSON-об’єкт` [A JSON object is required] | yes         |

#### 8.2. Values at the limits are accepted (data-driven)

**Steps:**

1. Send `POST /api/courses` with the row's `title`, `description`, `category` and `published: false`; register the course for cleanup
    - expect: status 201
2. Read `GET /api/admin/courses/<courseId>`
    - expect: status 200, `course` has the stored values from the table

| ID       | Priority | Scenario name                    | Sent                                                                                                                                                                     | Stored                                                                                         | Implemented |
| -------- | -------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ----------- |
| API-0514 | P3       | The shortest values are accepted | `title`: `Яя` with 2 spaces on each side; `description` and `category`: empty                                                                                            | `title`: `Яя`; `description` and `category`: empty                                             | yes         |
| API-0515 | P3       | The longest values are accepted  | `title`: 180 characters with 2 spaces on each side; `description`: 10000 characters, the first and last are spaces; `category`: 80 characters with 2 spaces on each side | `title` and `category` without the outer spaces (180 and 80 characters); `description` as sent | yes         |

### 9. Admin reads

**Start:** API · `GET /api/admin/courses`, `GET /api/admin/courses/:courseId`, `GET /api/admin/courses/:courseId/chapters/:chapterId`
**File:** `tests/api/admin-courses/admin-reads.spec.ts`
**Tags:** `@api`, `@admin-courses`
**Notes:** the sender is the admin. `published` is `0` or `1` in responses; `options` and `tests` are JSON strings.

#### 9.1. [API-0516] The admin reads courses and chapters with drafts and quiz answers

**Priority:** P2
**Implemented:** yes
**Setup:** through the API: a published course and a draft course with a unique title, description and category. The draft course has a published chapter `Перший` (notes `Notes`, video URL `https://video.example.test/a.mp4`, homework `Завдання`) and then a draft chapter `Чернетка розділу`. `Перший` has a quiz (`quizExercise`, answer `1`) and then a code exercise (`sumExercise`).

**Steps:**

1. Send `GET /api/admin/courses`
    - expect: status 200, the list has the published course with `published: 1` and the draft course with its title, description, category and `published: 0`
2. Send `GET /api/admin/courses/<draftCourseId>`
    - expect: status 200, `course` has the title, description, category and `published: 0`
    - expect: `chapters` is `Перший` and `Чернетка розділу`, in this order, with `published` `1` and `0`
    - expect: `Перший` has its `notes`, `video_url` and `homework`
3. Send `GET /api/admin/courses/<draftCourseId>/chapters/<chapterId>`
    - expect: status 200, `chapter.title` is `Перший`
    - expect: the quiz has `answer: 1` and `options` that parses to the quiz's options
    - expect: the code exercise has the `starter` and `tests` that parses to the exercise's tests

#### 9.2. An unknown course is not found (data-driven)

**Steps:**

1. As the admin, send the row's request with an unknown course ID
    - expect: status 404, error `Курс не знайдено`

| ID       | Priority | Scenario name                    | Request                                                      | Implemented |
| -------- | -------- | -------------------------------- | ------------------------------------------------------------ | ----------- |
| API-0517 | P3       | Unknown course can't be read     | `GET /api/admin/courses/<unknownId>`                         | yes         |
| API-0518 | P3       | Unknown course can't be replaced | `PATCH /api/courses/<unknownId>` with `{"title":"QA Title"}` | yes         |
| API-0519 | P3       | Unknown course can't be deleted  | `DELETE /api/courses/<unknownId>`                            | yes         |

## Findings

### Possible app bugs

- B6, confirmed by the user on 2026-12-27: silent cut in the course form (E2E-0510 to E2E-0512). The fields have `maxlength` (title 180, description 10000, category 80), so longer input is cut without a message and the form sends the cut value. Seen for the category on the settings form: 90 characters filled, 80 in the field; the other two limits were read from the fields' attributes. `lms.md` §Керування курсами says that both course forms don't cut long values: they show the API's error text and save nothing. The settings form is the same component, so it isn't tested separately.

### Corrections for `dojo-lms-business-context`

- None. What was missing in `references/flows.md` was added on 2026-12-27.

### Open questions

- E2E-0501, decided by the user on 2026-12-27: the list shows the newest course first, and this is a rule to test (`lms.md` §Керування курсами). The rest of the layout (a title link to the admin page with a badge, without description, category or search) follows from the heading `Усі курси` and the badges.
- E2E-0509, decided by the user on 2026-12-27: the page of a course without content is intended as it is. `Домашні роботи` has the text `Робіт на перевірку поки немає.`, the participants' heading is `Учасники (0)`, the lists of chapters and files are empty without a text, and every form for adding is there (`lms.md` §Керування курсами).
- API-0516, decided by the user on 2026-12-27: the format of the responses is intended and the test asserts it exactly: `published` is `0` or `1`, `options` and `tests` are JSON strings, although requests take a boolean and arrays (`lms.md` §HTTP API).
- The empty course list (`Створіть перший курс.`) isn't documented and can't be reached on the shared database. Not planned.
