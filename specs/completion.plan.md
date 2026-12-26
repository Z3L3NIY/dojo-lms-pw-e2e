# Completion Test Plan

## Application Overview

The dashboard `/dashboard`, `Моє навчання` [My learning], is a student's start page. It shows a card for each enrolled, published course: the status `У процесі` [In progress] or `Завершено` [Completed], the number of completed chapters, the percent and the link `Продовжити →` [Continue] to the chapter to work on next. A chapter is complete only when it is read, all its exercises are passed and its homework is accepted. A wrong result here tells a student that a course is finished when it isn't, or the other way round. Tests of other areas already cover the card of a new enrolment with two chapters (`У процесі`, `0 / 2`, `0%`: E2E-0603), one card after enrolling twice (E2E-0604), `Продовжити →` on the demo course for a new enrolment (E2E-0307), the greeting with the user's name (E2E-0104, E2E-0204), a guest's redirect from the dashboard (E2E-0209), and that homework of only whitespace gives no `ДЗ` tab and can't be sent (E2E-0903, API-0906). Left to later runs: unpublished courses and draft chapters as such (run 6), the lesson's read button for its own sake (run 7), editing exercises (run 9) and the admin as a participant (run 10).

## Test Scenarios

### 1. Dashboard cards

**Start:** `/dashboard` · new student (`signedInStudent`)
**File:** `tests/e2e/completion/dashboard.spec.ts`
**Tags:** `@e2e`, `@completion`
**Notes:** each test has its own courses with unique titles, created by the admin through the API. Find a card by its `h2` title. Match the status badge by exact text: the chapter counter also contains `Завершено`.

#### 1.1. [E2E-1001] Dashboard shows each enrolled course with its own progress

**Priority:** P1
**Implemented:** yes
**Setup:** three published courses whose chapters have only notes. Course A has one chapter, course B has three, course C has one. The student is enrolled in A and B, not in C. Through the API, the student marks the chapter of A and the first chapter of B as read.

**Steps:**

1. Open the dashboard
    - expect: the card of course A has the badge `Завершено`, the text `Завершено розділів: 1 / 1` [Chapters completed], the progress bar `Прогрес: <title of A>` [Progress] with the value `100`, the text `100%` and the link `Продовжити →`
    - expect: the card of course B has the badge `У процесі`, `Завершено розділів: 1 / 3`, the progress bar `Прогрес: <title of B>` with the value `33`, `33%` and the link `Продовжити →`
    - expect: there is no card for course C

#### 1.2. [E2E-1002] A course without published chapters stays at 0%

**Priority:** P2
**Implemented:** yes
**Setup:** a published course whose only chapter is a draft; the student is enrolled.

**Steps:**

1. Open the dashboard
    - expect: the course's card has the badge `У процесі`, `Завершено розділів: 0 / 0` and `0%`, and its progress bar has the value `0`
2. Click `Продовжити →` on the card
    - expect: the URL is `/courses/<courseId>`
    - expect: the level 1 heading is the course title

#### 1.3. [E2E-1003] New student sees an empty dashboard with a link to the catalog

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Open the dashboard
    - expect: the level 1 heading `Моє навчання` is visible
    - expect: the text `Ви ще не записані на курси.` [You aren't enrolled in any courses yet] is visible
    - expect: there are no course cards
    - expect: the link `Обрати курс →` [Choose a course] is visible
2. Click `Обрати курс →`
    - expect: the URL is `/courses`

### 2. Continuing a course

**Start:** `/dashboard` · new student (`signedInStudent`)
**File:** `tests/e2e/completion/continue-link.spec.ts`
**Tags:** `@e2e`, `@completion`
**Notes:** each test has its own published course with the published chapters `Перший`, `Другий` and `Третій`, in this order. Each chapter has homework and one quiz. The student is enrolled.

#### 2.1. `Продовжити →` opens the chapter that needs the student (data-driven)

**Setup:** the admin and the student bring each chapter into the state from the table, through the API. `done`: marked as read, quiz answered correctly, homework sent and accepted. `not read`: as `done`, but not marked as read. `quiz wrong`: as `done`, but the only quiz answer is wrong. `no homework`: read and quiz answered correctly, nothing sent. `returned`: as `done`, but the admin returns the homework for revision, with a comment. `pending`: as `done`, but the homework isn't reviewed. `untouched`: the student did nothing.

**Steps:**

1. Open the dashboard
    - expect: the course's card shows the counter from the table
2. Click `Продовжити →` on the card
    - expect: the URL is `/learn/<courseId>/<chapterId>` of the target chapter from the table
    - expect: the level 1 heading is the target chapter's title

| ID       | Priority | Scenario name                                                      | `Перший` | `Другий`    | `Третій`  | Counter                     | Target   | Implemented |
| -------- | -------- | ------------------------------------------------------------------ | -------- | ----------- | --------- | --------------------------- | -------- | ----------- |
| E2E-1004 | P1       | Continue opens the first unread chapter                            | done     | not read    | untouched | `Завершено розділів: 1 / 3` | `Другий` | yes         |
| E2E-1005 | P2       | Continue opens a chapter with a quiz that isn't passed             | done     | quiz wrong  | untouched | `Завершено розділів: 1 / 3` | `Другий` | yes         |
| E2E-1006 | P2       | Continue opens a chapter whose homework isn't sent                 | done     | no homework | untouched | `Завершено розділів: 1 / 3` | `Другий` | yes         |
| E2E-1007 | P2       | Continue opens a chapter whose homework is returned                | done     | returned    | untouched | `Завершено розділів: 1 / 3` | `Другий` | yes         |
| E2E-1008 | P2       | Continue skips a chapter that only waits for a review              | pending  | done        | untouched | `Завершено розділів: 1 / 3` | `Третій` | yes         |
| E2E-1009 | P2       | Continue opens the chapter that waits for a review if nothing else | done     | pending     | done      | `Завершено розділів: 2 / 3` | `Другий` | yes         |
| E2E-1010 | P2       | Continue opens the first chapter of a completed course             | done     | done        | done      | `Завершено розділів: 3 / 3` | `Перший` | yes         |

### 3. Completing a chapter

**Start:** `/dashboard` · new student (`signedInStudent`)
**File:** `tests/e2e/completion/chapter-completion.spec.ts`
**Tags:** `@e2e`, `@completion`
**Notes:** each test has its own published course with one published chapter, and the student is enrolled. Progress, attempts, homework and reviews go through the API; the result is read on the dashboard.

#### 3.1. A chapter is complete only with everything done (data-driven)

**Setup:** the chapter has homework, one quiz and one JavaScript exercise. The student and the admin do what the row says. Read `no`: the chapter isn't marked as read. Quiz `right` or `wrong`: one answer. JavaScript `passed` or `failed`: one attempt sent with `passed: true` or `false`. `—`: no attempt. Homework `accepted` or `returned` (with a comment): sent, then reviewed; `pending`: sent only; `not sent`: nothing.

**Steps:**

1. Open the dashboard
    - expect: the course's card has the badge, the chapter counter and the percent from the table

| ID       | Priority | Scenario name                                             | Read | Quiz  | JavaScript | Homework | Badge       | Counter                     | Percent | Implemented |
| -------- | -------- | --------------------------------------------------------- | ---- | ----- | ---------- | -------- | ----------- | --------------------------- | ------- | ----------- |
| E2E-1011 | P1       | Reading alone doesn't complete a chapter                  | yes  | —     | —          | not sent | `У процесі` | `Завершено розділів: 0 / 1` | `0%`    | yes         |
| E2E-1012 | P1       | A read chapter with all work done is complete             | yes  | right | passed     | accepted | `Завершено` | `Завершено розділів: 1 / 1` | `100%`  | yes         |
| E2E-1013 | P1       | An unread chapter isn't complete                          | no   | right | passed     | accepted | `У процесі` | `Завершено розділів: 0 / 1` | `0%`    | yes         |
| E2E-1014 | P1       | A wrong quiz answer keeps the chapter incomplete          | yes  | wrong | passed     | accepted | `У процесі` | `Завершено розділів: 0 / 1` | `0%`    | yes         |
| E2E-1015 | P1       | A failed JavaScript exercise keeps the chapter incomplete | yes  | right | failed     | accepted | `У процесі` | `Завершено розділів: 0 / 1` | `0%`    | yes         |
| E2E-1016 | P1       | Homework that isn't sent keeps the chapter incomplete     | yes  | right | passed     | not sent | `У процесі` | `Завершено розділів: 0 / 1` | `0%`    | yes         |
| E2E-1017 | P1       | Pending homework keeps the chapter incomplete             | yes  | right | passed     | pending  | `У процесі` | `Завершено розділів: 0 / 1` | `0%`    | yes         |
| E2E-1018 | P1       | Returned homework keeps the chapter incomplete            | yes  | right | passed     | returned | `У процесі` | `Завершено розділів: 0 / 1` | `0%`    | yes         |

#### 3.2. [E2E-1019] Homework of only whitespace isn't needed for completion

**Priority:** P2
**Implemented:** yes
**Setup:** the chapter has no exercises, and its `homework` is spaces, a tab and a line break (`blankHomework`), saved by the admin through the API.

**Steps:**

1. Open the dashboard
    - expect: the course's card has the badge `У процесі`, `Завершено розділів: 0 / 1` and `0%`
2. Mark the chapter as read through the API and reload the page
    - expect: the card has the badge `Завершено`, `Завершено розділів: 1 / 1` and `100%`

### 4. Course percent

**Start:** `/dashboard` · new student (`signedInStudent`)
**File:** `tests/e2e/completion/course-percent.spec.ts`
**Tags:** `@e2e`, `@completion`
**Notes:** each test has its own published course, and the student is enrolled. The chapters have only notes, so marking one as read (through the API) completes it. The dashboard shows a change after a reload.

#### 4.1. [E2E-1020] Percent follows completed chapters until the course is completed

**Priority:** P1
**Implemented:** yes
**Setup:** three published chapters and one draft chapter.

**Steps:**

1. Open the dashboard
    - expect: the course's card has the badge `У процесі`, `Завершено розділів: 0 / 3` and `0%`
2. Mark the first chapter as read and reload the page
    - expect: `У процесі`, `Завершено розділів: 1 / 3`, `33%`
3. Mark the second chapter as read and reload the page
    - expect: `У процесі`, `Завершено розділів: 2 / 3`, `67%`
4. Mark the third chapter as read and reload the page
    - expect: the badge is `Завершено`, with `Завершено розділів: 3 / 3` and `100%`
    - expect: the progress bar has the value `100`

#### 4.2. [E2E-1021] 199 of 200 chapters show 99%, not a completed course

**Priority:** P2
**Implemented:** yes
**Setup:** 200 published chapters; the student has marked 199 of them as read. About 400 API requests: put the repetition in a fixture or helper.

**Steps:**

1. Open the dashboard
    - expect: the course's card has the badge `У процесі`, `Завершено розділів: 199 / 200` and `99%`
    - expect: the progress bar has the value `99`
2. Mark the last chapter as read and reload the page
    - expect: the badge is `Завершено`, with `Завершено розділів: 200 / 200` and `100%`

### 5. Progress that drops

**Start:** `/dashboard` · new student (`signedInStudent`)
**File:** `tests/e2e/completion/progress-drop.spec.ts`
**Tags:** `@e2e`, `@completion`
**Notes:** each test has its own published course, and the student is enrolled and has completed it before step 1 (through the API). Other changes go through the API unless a step says to click. The dashboard shows a change after a reload.

#### 5.1. [E2E-1022] Publishing a new chapter lowers the progress

**Priority:** P2
**Implemented:** yes
**Setup:** one published chapter with only notes, marked as read.

**Steps:**

1. Open the dashboard
    - expect: the course's card has the badge `Завершено`, `Завершено розділів: 1 / 1` and `100%`
2. As the admin, add a draft chapter, and reload the page
    - expect: the card still has `Завершено`, `Завершено розділів: 1 / 1` and `100%`
3. As the admin, publish that chapter, and reload the page
    - expect: the card has `У процесі`, `Завершено розділів: 1 / 2` and `50%`

#### 5.2. [E2E-1023] Adding an exercise lowers the progress until it is passed

**Priority:** P2
**Implemented:** yes
**Setup:** two published chapters with only notes, both marked as read.

**Steps:**

1. Open the dashboard
    - expect: the course's card has the badge `Завершено`, `Завершено розділів: 2 / 2` and `100%`
2. As the admin, add a quiz to the second chapter, and reload the page
    - expect: the card has `У процесі`, `Завершено розділів: 1 / 2` and `50%`
3. As the student, answer the quiz correctly, and reload the page
    - expect: the card has `Завершено`, `Завершено розділів: 2 / 2` and `100%`

#### 5.3. [E2E-1024] Returning accepted homework lowers the progress

**Priority:** P3
**Implemented:** yes
**Setup:** one published chapter with homework, marked as read; the student's homework is sent and accepted.

**Steps:**

1. Open the dashboard
    - expect: the course's card has the badge `Завершено`, `Завершено розділів: 1 / 1` and `100%`
2. As the admin, return the homework for revision with a comment, and reload the page
    - expect: the card has `У процесі`, `Завершено розділів: 0 / 1` and `0%`

#### 5.4. [E2E-1025] Undoing the read mark lowers the progress

**Priority:** P3
**Implemented:** yes
**Setup:** two published chapters with only notes, both marked as read.

**Steps:**

1. Open the dashboard
    - expect: the course's card has the badge `Завершено`, `Завершено розділів: 2 / 2` and `100%`
2. Click `Продовжити →` on the card, which opens the first chapter
    - expect: the button `Скасувати позначку прочитання` [Undo the read mark] and the text `✓ Конспект прочитано` [Notes read] are visible
3. Click `Скасувати позначку прочитання`
    - expect: the button `Позначити як прочитане` [Mark as read] is visible
    - expect: the text `✓ Конспект прочитано` is gone
4. Click the link `← Моє навчання`
    - expect: the card has `У процесі`, `Завершено розділів: 1 / 2` and `50%`

## Findings

### Possible app bugs

- None.

### Corrections for `dojo-lms-business-context`

- None.

### Open questions

- None. Answered by `lms.md` §Сторінка «Моє навчання», §Вкладки розділу and §HTTP API (app commit `3e62044`): what a card shows, the empty dashboard, and undoing the read mark. That returning accepted homework lowers the progress follows from §Основні правила: completion needs `ACCEPTED`.

Not documented and not tested, by the user's decision on 2026-12-26: the order of the cards (the newest course first).
