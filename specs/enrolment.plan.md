# Enrolment Test Plan

## Application Overview

Every published course has a public page, `/courses/:courseId`, with its Markdown description, its numbered programme of published chapters and one action that fits the visitor: a guest is offered to sign in, a student to enrol, and an enrolled student or an admin to go to learning. Students enrol themselves for free, which opens the lessons and puts the course on their dashboard. It is the start of everything a student does, so enrolment must work and the public page must not reveal what is inside the lessons. Tests of other areas already cover: an enrolment request with an ended or invalid session (E2E-0302, API-0405 to API-0408). Left to later runs in `specs/testable-features.md`: the guest's 401, the `Origin` check and closed lessons for students who aren't enrolled (run 2), draft courses, including enrolment in them, and draft chapters beyond the public programme (run 6), raw HTML in Markdown and the empty programme's text (run 7), participants and enrolled admins (run 10).

## Test Scenarios

### 1. Course page for a guest

**Start:** `/courses/:courseId` of an own course · guest
**File:** `tests/e2e/enrolment/course-page.spec.ts`
**Tags:** `@e2e`, `@enrolment`

#### 1.1. [E2E-0601] Guest reads the description and the numbered programme of a published course

**Priority:** P2
**Implemented:** yes
**Setup:** the admin creates through the API a published course with a unique title, no category and the Markdown description `## Що ви вивчите\n\n- перший пункт\n\n**Важливо:** тест.\n\n[Документація](https://playwright.dev)` (`\n` is a line break). Then the chapters, in this order: `Чернетка розділу` (draft), `Перший розділ` (published), `Другий розділ` (published).

**Steps:**

1. Open the course page
    - expect: the level 1 heading is the course title
    - expect: the description shows the level 2 heading `Що ви вивчите`, a list item `перший пункт`, the bold text `Важливо:` and the link `Документація` to `https://playwright.dev`
    - expect: under the heading `Програма курсу` [Course programme] the list has exactly two items, `01 / Перший розділ` and `02 / Другий розділ`, in this order
    - expect: the chapter titles aren't links
    - expect: the text `Чернетка розділу` isn't on the page

#### 1.2. [E2E-0602] Guest is offered to sign in to start learning

**Priority:** P2
**Implemented:** yes
**Setup:** the admin creates through the API a published course with a unique title and one published chapter, `Перший розділ`.

**Steps:**

1. Open the course page
    - expect: the link `Увійти для навчання` [Sign in to learn] is visible
    - expect: there is no button `Записатися на курс` [Enrol in the course] and no link `Перейти до навчання` [Go to learning]
2. Click `Увійти для навчання`
    - expect: the URL is `/sign-in`
    - expect: the level 1 heading is `Увійти до навчання` [Sign in to learn]

### 2. Enrolling from the course page

**Start:** `/courses/:courseId` of an own course · new student (`signedInStudent`)
**File:** `tests/e2e/enrolment/enrol.spec.ts`
**Tags:** `@e2e`, `@enrolment`

#### 2.1. [E2E-0603] Student enrols in a published course and gets access to its lessons

**Priority:** P1
**Implemented:** yes
**Setup:** the admin creates through the API a published course with a unique title, then two published chapters in this order: `Перший розділ` with the notes `Notes of the first chapter`, and `Другий розділ`.

**Steps:**

1. Open the course page
    - expect: the button `Записатися на курс` [Enrol in the course] is visible
    - expect: there is no link `Перейти до навчання` [Go to learning]
    - expect: the chapter titles `Перший розділ` and `Другий розділ` aren't links
2. Click `Записатися на курс`
    - expect: the link `Перейти до навчання` replaces the button
    - expect: the chapter titles are links
    - expect: the URL is still the course page
3. Reload the page
    - expect: the link `Перейти до навчання` is visible and there is no button `Записатися на курс`
4. Click `Перейти до навчання`
    - expect: the URL is `/learn/<courseId>/<ID of Перший розділ>`
    - expect: the level 1 heading is `Перший розділ`
    - expect: the text `Notes of the first chapter` is visible
5. Open `/dashboard`
    - expect: the course's card shows `У процесі` [In progress], `Завершено розділів: 0 / 2` [Chapters completed: 0 / 2] and `0%`

#### 2.2. [E2E-0604] Enrolling again from an outdated tab isn't an error

**Priority:** P3
**Implemented:** yes
**Setup:** the admin creates through the API a published course with a unique title and one published chapter, `Перший розділ`.

**Steps:**

1. Open the course page
    - expect: the button `Записатися на курс` [Enrol in the course] is visible
2. Open the same course page in a second tab
    - expect: the button `Записатися на курс` is visible
3. In the first tab, click `Записатися на курс`
    - expect: the link `Перейти до навчання` [Go to learning] is visible
4. In the second tab, which still shows the button, click `Записатися на курс`
    - expect: the response of `POST /api/courses/<courseId>/enroll` has status 200
    - expect: the link `Перейти до навчання` replaces the button
    - expect: there is no alert in the main area
5. Open `/dashboard`
    - expect: exactly one card has the course title

#### 2.3. [E2E-0605] Student enrolled in a course without published chapters is told about the enrolment

**Priority:** P3
**Implemented:** yes
**Setup:** the admin creates through the API a published course with a unique title and no chapters.

**Steps:**

1. Open the course page
    - expect: the button `Записатися на курс` [Enrol in the course] is visible
2. Click `Записатися на курс`
    - expect: the text `Ви записані на курс.` [You are enrolled in the course.] replaces the button
    - expect: there is no link `Перейти до навчання` [Go to learning]

### 3. Course page for the admin

**Start:** `/courses/:courseId` of an own course · seeded admin (`signedInAs`)
**File:** `tests/e2e/enrolment/course-page-admin.spec.ts`
**Tags:** `@e2e`, `@enrolment`

#### 3.1. [E2E-0606] Admin is offered to go to learning without enrolling

**Priority:** P3
**Implemented:** yes
**Setup:** the admin creates through the API a published course with a unique title, then the chapters in this order: `Чернетка розділу` (draft), `Перший розділ` (published), `Другий розділ` (published).

**Steps:**

1. Open the course page
    - expect: the link `Перейти до навчання` [Go to learning] is visible
    - expect: there is no button `Записатися на курс` [Enrol in the course]
    - expect: the chapter titles `Перший розділ` and `Другий розділ` are links
2. Click `Перейти до навчання`
    - expect: the URL is `/learn/<courseId>/<ID of Перший розділ>`, the first published chapter
    - expect: the level 1 heading is `Перший розділ`

### 4. Public course responses

**Start:** API · `GET /api/courses/:courseId`, and `GET /courses/:courseId` (the page's HTML document)
**File:** `tests/api/enrolment/course-content.spec.ts`
**Tags:** `@api`, `@enrolment`
**Notes:** the private texts are `SECRET-NOTES-1`, `SECRET-HOMEWORK-1`, `https://example.com/secret-video-1`, `SECRET-NOTES-2`, `SECRET-DRAFT-NOTES` and the draft chapter's title `Чернетка розділу`.

#### 4.1. Public course details list only the titles of published chapters (data-driven)

**Setup:** the admin creates through the API a published course with a unique title, then the chapters in this order: `Чернетка розділу` (draft, notes `SECRET-DRAFT-NOTES`), `Перший розділ` (published, notes `SECRET-NOTES-1`, video URL `https://example.com/secret-video-1`, homework `SECRET-HOMEWORK-1`), `Другий розділ` (published, notes `SECRET-NOTES-2`).

**Steps:**

1. Send `GET /api/courses/<courseId>` as the sender from the table
    - expect: status 200
    - expect: `course.title` is the course title and `enrolled` is `false`
    - expect: `chapters` holds exactly two objects, for `Перший розділ` and `Другий розділ` in this order, each with only `id` and `title`
    - expect: the response body contains none of the private texts

| ID       | Priority | Scenario name                                        | Sender      | Implemented |
| -------- | -------- | ---------------------------------------------------- | ----------- | ----------- |
| API-0601 | P1       | Guest gets no lesson content from the course API     | guest       | yes         |
| API-0602 | P1       | Unenrolled student gets no lesson content in the API | new student | yes         |

#### 4.2. The public course page doesn't carry lesson content (data-driven)

**Setup:** the admin creates through the API a published course with a unique title, then the chapters in this order: `Чернетка розділу` (draft, notes `SECRET-DRAFT-NOTES`), `Перший розділ` (published, notes `SECRET-NOTES-1`, video URL `https://example.com/secret-video-1`, homework `SECRET-HOMEWORK-1`), `Другий розділ` (published, notes `SECRET-NOTES-2`).

**Steps:**

1. Request the page `GET /courses/<courseId>` as the sender from the table and read the whole response body, including the data in its scripts
    - expect: status 200
    - expect: the body contains `Перший розділ` and `Другий розділ`
    - expect: the body contains none of the private texts

| ID       | Priority | Scenario name                                     | Sender      | Implemented |
| -------- | -------- | ------------------------------------------------- | ----------- | ----------- |
| API-0603 | P1       | Guest's course page holds no lesson content       | guest       | yes         |
| API-0604 | P1       | Unenrolled student's page holds no lesson content | new student | yes         |

## Findings

### Possible app bugs

- None.

### Corrections for `dojo-lms-business-context`

- None open. `references/flows.md` §Course page and enrolment now says that any admin sees `Ви записані на курс.` on a published course without published chapters.

### Open questions

- The category above the title, or `// курс` without one, isn't documented. The user decided on 2026-12-26 not to test it here; run 13 covers categories in the catalog.

Answered by `lms.md` §Сторінка курсу (app commit `337e523`): the action for each visitor, the target of `Перейти до навчання`, enrolling twice, the programme's numbers and links, and the admin's `Ви записані на курс.`. Not tested, by the user's decision: that link for a student with progress, and the admin's text.
