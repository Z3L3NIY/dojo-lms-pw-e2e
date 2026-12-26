# Drafts Test Plan

## Application Overview

A course or a chapter is a draft until the admin ticks `Опубліковано` [Published]. A draft course isn't in the catalog, has no public page and can't be enrolled in, not even by the admin. Unpublishing a course takes it away from enrolled students until it is published again. A draft chapter is invisible to students inside a published course. A hole here shows unfinished or withdrawn content, and a course that doesn't come back leaves students without their work.

Tests of other areas already cover parts of this. Draft chapters: the public course page and API for a guest and an unenrolled student (E2E-0601, API-0601 to API-0604); `Перейти до навчання` [Go to learning] for the admin skips a draft first chapter (E2E-0606); the dashboard counter and percent ignore drafts (E2E-1002, E2E-1020, E2E-1022); a guest and an unenrolled student are turned away from a draft chapter's URL (E2E-0706, E2E-0713). Admin and guest with draft courses: a guest is sent from a draft course's lesson to sign in (E2E-0707); the admin opens and uses draft lessons (API-0798, E2E-0714 to E2E-0716). Nothing yet covers a draft course in the catalog, on its public page, in the public API or in enrolment, unpublishing a course, a draft chapter for an enrolled student, or the default of the `Опубліковано` checkbox. Left to later runs: editing, publishing and unpublishing through the admin forms, and a `PATCH` without `published` (run 8).

## Test Scenarios

### 1. Drafts in the catalog

**Start:** `/courses` · guest
**File:** `tests/e2e/drafts/catalog.spec.ts`
**Tags:** `@e2e`, `@drafts`
**Notes:** `<title>` is the unique title of the test's published course. Open the catalog with the search `/courses?q=<title>`, so that other tests' courses don't appear. A catalog card is an `article` with the title in an `h2`.

#### 1.1. [E2E-1101] A draft course isn't in the catalog and has no public page

**Priority:** P1
**Implemented:** yes
**Setup:** the admin creates through the API a published course `<title>` and a draft course `<title> чернетка` [draft] with one published chapter. Each course has its own unique category.

**Steps:**

1. Open the catalog with the search `<title>`
    - expect: the heading `<title>` is visible
    - expect: there is no heading `<title> чернетка`
    - expect: the combobox `Категорія` [Category] has an option with the published course's category and none with the draft course's
2. Open `/courses/<draftCourseId>`
    - expect: the level 1 heading is `Сторінку не знайдено` [Page not found]
    - expect: the link `Повернутися до курсів →` [Back to courses] is visible
    - expect: the text `<title> чернетка` isn't on the page

#### 1.2. [E2E-1102] The catalog counts only published chapters

**Priority:** P2
**Implemented:** yes
**Setup:** a published course `<title>` with the chapters `Перший` (published), `Чернетка розділу` (draft) and `Третій` (published).

**Steps:**

1. Open the catalog with the search `<title>`
    - expect: the course's card has the text `Розділів: 2` [Chapters]

### 2. Draft course requests

**Start:** API · `GET /api/courses/:courseId`, `GET /api/courses?q=…`, `POST /api/courses/:courseId/enroll`, `GET /api/courses/:courseId/chapters/:chapterId`, and `GET /courses/:courseId` and `GET /learn/:courseId/:chapterId` (the pages' HTML documents)
**File:** `tests/api/drafts/draft-course.spec.ts`
**Tags:** `@api`, `@drafts`
**Notes:** each test has a published course with the unique title `<title>` and a draft course `<title> чернетка` with one published chapter, both created by the admin through the API.

#### 2.1. A draft course is hidden from every reader (data-driven)

**Steps:**

1. Read the draft course as the admin, `GET /api/admin/courses/<draftCourseId>`
    - expect: status 200, `course.published` is `0`
2. Send `GET /api/courses/<draftCourseId>` as the sender from the table
    - expect: status 404, error `Курс не знайдено` [Course not found]
3. Send `GET /api/courses?q=<title>` as the same sender
    - expect: status 200, the list has the published course's ID and not the draft course's ID
4. Request the page `GET /courses/<draftCourseId>` as the same sender
    - expect: status 404

| ID       | Priority | Scenario name                          | Sender      | Implemented |
| -------- | -------- | -------------------------------------- | ----------- | ----------- |
| API-1101 | P1       | Guest can't read a draft course        | guest       | yes         |
| API-1102 | P1       | Student can't read a draft course      | new student | yes         |
| API-1103 | P1       | Admin gets no public draft course page | admin       | yes         |

#### 2.2. A draft course can't be enrolled in (data-driven)

**Steps:**

1. Send `POST /api/courses/<draftCourseId>/enroll` as the sender from the table
    - expect: status 404, error `Курс не знайдено`

| ID       | Priority | Scenario name                  | Sender      | Implemented |
| -------- | -------- | ------------------------------ | ----------- | ----------- |
| API-1104 | P1       | Student can't enrol in a draft | new student | yes         |
| API-1105 | P2       | Admin can't enrol in a draft   | admin       | yes         |

#### 2.3. [API-1111] An unenrolled student gets 404 for a draft course's lesson

**Priority:** P2
**Implemented:** yes
**Notes:** the sender is a new student without any enrolment. In a published course the same requests give `403` and a redirect to `/courses` (API-0774, E2E-0712): whether the course is published is checked before the enrolment.

**Steps:**

1. Send `GET /api/courses/<draftCourseId>/chapters/<chapterId>`
    - expect: status 404, error `Курс не знайдено`
2. Request the page `GET /learn/<draftCourseId>/<chapterId>`
    - expect: status 404

### 3. Unpublishing a course

**Start:** `/dashboard` · new student (`signedInStudent`)
**File:** `tests/e2e/drafts/unpublish.spec.ts`
**Tags:** `@e2e`, `@drafts`
**Notes:** each test has its own published course with the published chapters `Перший` and `Другий`, which have no exercises or homework. The student is enrolled and has marked `Перший` as read (through the API). The admin unpublishes and publishes through the API, sending all course fields. The dashboard shows a change after a reload.

#### 3.1. [E2E-1103] Unpublishing a course takes it away from an enrolled student

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Open the dashboard
    - expect: the course's card has `Завершено розділів: 1 / 2` [Chapters completed] and `50%`
2. As the admin, unpublish the course, and reload the page
    - expect: there is no card for the course
    - expect: the text `Ви ще не записані на курси.` [You aren't enrolled in any courses yet] is visible
3. Open the lesson of `Перший`, `/learn/<courseId>/<chapterId>`
    - expect: the level 1 heading is `Сторінку не знайдено`

#### 3.2. [E2E-1104] Publishing the course again brings it back with its progress

**Priority:** P1
**Implemented:** yes
**Setup:** the admin has also unpublished the course.

**Steps:**

1. Open the dashboard
    - expect: the text `Ви ще не записані на курси.` is visible
2. As the admin, publish the course, and reload the page
    - expect: the course's card has the badge `У процесі` [In progress], `Завершено розділів: 1 / 2` and `50%`
3. Click `Продовжити →` [Continue] on the card
    - expect: the level 1 heading is `Другий`

### 4. Requests to an unpublished course

**Start:** API · the course, lesson, file and learning endpoints of an own course
**File:** `tests/api/drafts/unpublished-course.spec.ts`
**Tags:** `@api`, `@drafts`
**Notes:** each test has its own published course with one published chapter with homework and a quiz (options `Варіант А`, `Варіант Б`, `Варіант В`, answer `1`), and a file `material.txt` with the content `material`. The sender is the enrolled new student. The admin unpublishes and publishes through the API, sending all course fields.

#### 4.1. [API-1106] An enrolled student can't read an unpublished course

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Read the lesson `GET /api/courses/<courseId>/chapters/<chapterId>` and download the file `GET /api/courses/<courseId>/attachments/<fileId>`
    - expect: status 200 for both
2. As the admin, unpublish the course
3. Read the lesson and download the file again
    - expect: status 404, error `Курс не знайдено` for both
4. Send `GET /api/courses/<courseId>`
    - expect: status 404, error `Курс не знайдено`
5. Request the page `GET /courses/<courseId>`
    - expect: status 404

#### 4.2. [API-1107] Publishing again returns the lesson, the file and the student's work

**Priority:** P1
**Implemented:** yes
**Setup:** the student has marked the chapter as read, answered the quiz with `1` and sent the homework `Відповідь студента`.

**Steps:**

1. As the admin, unpublish the course
2. Read the lesson
    - expect: status 404
3. As the admin, publish the course
4. Read the lesson
    - expect: status 200, `read` is `true`, the quiz has `passed: 1`, `submission.status` is `PENDING` and `submission.content` is `Відповідь студента`
5. Download the file
    - expect: status 200 with `material`

#### 4.3. [API-1108] An unpublished course takes no progress, attempts or homework

**Priority:** P2
**Implemented:** yes
**Setup:** the admin has also unpublished the course.

**Steps:**

1. Send `POST …/chapters/<chapterId>/progress` with `{"done":true}`
    - expect: status 404, error `Курс не знайдено`
2. Send `POST …/chapters/<chapterId>/exercises/<quizId>/attempt` with `{"answer":1}`
    - expect: status 404, error `Курс не знайдено`
3. Send `POST …/chapters/<chapterId>/homework` with `{"content":"Відповідь студента"}`
    - expect: status 404, error `Курс не знайдено`
4. As the admin, publish the course, and read the lesson as the student
    - expect: `read` is `false`, the quiz has `passed: 0` and `submission` is `null`

### 5. A draft chapter in the lesson

**Start:** `/courses/<courseId>` · new student (`signedInStudent`)
**File:** `tests/e2e/drafts/draft-chapter.spec.ts`
**Tags:** `@e2e`, `@drafts`

#### 5.1. [E2E-1105] An enrolled student's lessons skip a draft chapter

**Priority:** P1
**Implemented:** yes
**Setup:** a published course with the chapters `Перший` (published), `Чернетка розділу` (draft) and `Третій` (published); the student is enrolled.

**Steps:**

1. Open the course page
    - expect: `Програма курсу` [Course programme] has exactly the items `01 / Перший` and `02 / Третій`
2. Click `Перейти до навчання`
    - expect: the level 1 heading is `Перший`
    - expect: the `complementary` block with `Розділи` [Chapters] has the links `1. Перший` and `2. Третій`, and no link with `Чернетка розділу`
3. Click `Наступний розділ →` [Next chapter]
    - expect: the level 1 heading is `Третій`
4. Click `← Попередній розділ` [Previous chapter]
    - expect: the level 1 heading is `Перший`
5. Open the draft chapter's URL, `/learn/<courseId>/<draftChapterId>`
    - expect: the level 1 heading is `Сторінку не знайдено`
    - expect: the text `Чернетка розділу` isn't on the page

### 6. Requests to a draft chapter

**Start:** API · the lesson and learning endpoints of an own course
**File:** `tests/api/drafts/draft-chapter.spec.ts`
**Tags:** `@api`, `@drafts`
**Notes:** each test has its own published course with a published chapter `Перший` and a draft chapter `Чернетка розділу` with the notes `SECRET-DRAFT-NOTES`, homework `SECRET-DRAFT-HOMEWORK` and a quiz (options `Варіант А`, `Варіант Б`, `Варіант В`, answer `1`). The sender is the enrolled new student.

#### 6.1. [API-1109] An enrolled student gets nothing of a draft chapter

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Send `GET /api/courses/<courseId>/chapters/<draftChapterId>`
    - expect: status 404, error `Розділ не знайдено` [Chapter not found]
2. Request the page `GET /learn/<courseId>/<draftChapterId>`
    - expect: status 404, the body doesn't contain `SECRET-DRAFT`
3. Send `GET /api/courses/<courseId>/chapters/<chapterId>` of the published chapter
    - expect: status 200, `chapters` lists only `Перший`
    - expect: the body doesn't contain `SECRET-DRAFT` or the draft chapter's ID
4. Request the page `GET /learn/<courseId>/<chapterId>` and read the whole response body, including the data in its scripts
    - expect: status 200, the body contains `Перший` and none of `Чернетка розділу`, `SECRET-DRAFT` and the draft chapter's ID

#### 6.2. [API-1110] A draft chapter takes no progress, attempts or homework

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Send `POST …/chapters/<draftChapterId>/progress` with `{"done":true}`
    - expect: status 404, error `Розділ не знайдено`
2. Send `POST …/chapters/<draftChapterId>/exercises/<quizId>/attempt` with `{"answer":1}`
    - expect: status 404, error `Розділ не знайдено`
3. Send `POST …/chapters/<draftChapterId>/homework` with `{"content":"Відповідь студента"}`
    - expect: status 404, error `Розділ не знайдено`
4. As the admin, publish the draft chapter, and read its lesson as the student
    - expect: status 200, `read` is `false`, the quiz has `passed: 0` and `submission` is `null`

### 7. A new course is a draft unless published

**Start:** `/admin/courses` · seeded admin (`signedInAs`)
**File:** `tests/e2e/drafts/new-course.spec.ts`
**Tags:** `@e2e`, `@drafts`
**Notes:** the test only adds a course with a unique title, through the form `Новий курс` [New course]. Register it for cleanup right after it's created. `Опубліковано` is also a badge in the course list: find the badge in the list item with the course's title.

#### 7.1. The `Опубліковано` checkbox decides whether a new course is public (data-driven)

**Steps:**

1. Open course management
    - expect: the checkbox `Опубліковано` of the new course form isn't checked
2. Type the title in `Назва курсу` [Course title], set the checkbox as the table says, and click `Створити курс` [Create course]
    - expect: the URL is `/admin/courses/<courseId>` and the level 1 heading is the title
    - expect: the checkbox `Опубліковано` in `Налаштування курсу` [Course settings] has the state from the table
3. Open `/admin/courses`
    - expect: the course's list item has the badge from the table
4. Open `/courses/<courseId>`
    - expect: the level 1 heading is the one from the table

| ID       | Priority | Scenario name                                | Set the checkbox | State in settings | Badge          | Public page heading    | Implemented |
| -------- | -------- | -------------------------------------------- | ---------------- | ----------------- | -------------- | ---------------------- | ----------- |
| E2E-1106 | P2       | A course created without the tick is a draft | left unticked    | unchecked         | `Чернетка`     | `Сторінку не знайдено` | yes         |
| E2E-1107 | P3       | A course created with the tick is published  | ticked           | checked           | `Опубліковано` | the course's title     | yes         |

### 8. A new chapter is a draft unless published

**Start:** `/admin/courses/<courseId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/drafts/new-chapter.spec.ts`
**Tags:** `@e2e`, `@drafts`
**Notes:** each test has its own published course without chapters, created through the API. The collapsed block `Новий розділ` [New chapter] has its own checkbox `Опубліковано`; the course settings have another one, so scope to the block.

#### 8.1. The `Опубліковано` checkbox decides whether a new chapter is public (data-driven)

**Steps:**

1. Open the admin course page and `Новий розділ`
    - expect: the block's checkbox `Опубліковано` isn't checked
2. Type `Новий чорновик або урок` in `Назва розділу` [Chapter title], set the checkbox as the table says, and click `Створити розділ` [Create chapter]
    - expect: the level 1 heading is `Новий чорновик або урок`
    - expect: the checkbox `Опубліковано` on the chapter page has the state from the table
3. Open the public course page `/courses/<courseId>`
    - expect: the heading `Програма курсу` is visible
    - expect: the programme has exactly the items from the table

| ID       | Priority | Scenario name                                 | Set the checkbox | State on the chapter page | Programme items                | Implemented |
| -------- | -------- | --------------------------------------------- | ---------------- | ------------------------- | ------------------------------ | ----------- |
| E2E-1108 | P2       | A chapter created without the tick is a draft | left unticked    | unchecked                 | none                           | yes         |
| E2E-1109 | P3       | A chapter created with the tick is published  | ticked           | checked                   | `01 / Новий чорновик або урок` | yes         |

## Findings

### Possible app bugs

- None.

### Corrections for `dojo-lms-business-context`

- None.

### Open questions

- None. Answered by `lms.md` (app commit `4c46774`): §Основні правила (unpublishing keeps enrolments, files and the students' work; nobody can enrol themselves in a draft course), §Доступ до сторінок (the `404` answers for a draft course and a draft chapter), §Фільтри каталогу (the categories offered) and §Картка курсу в каталозі (the chapter count).
