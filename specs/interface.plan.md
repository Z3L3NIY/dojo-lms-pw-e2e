# Interface Test Plan

## Application Overview

This plan covers what every page owes its users apart from its own feature: a form that gets no answer says `Помилка мережі` [Network error] and keeps the input, nothing is sent twice while a request runs, the main flows work with the keyboard and at phone width, controls have accessible names, a missing page shows a 404 page, and the header and the start addresses lead where they should. It matters to students on bad connections, on phones, or without a mouse. Tests of other areas already cover: the guest header links to `/sign-up` and `/sign-in` (E2E-0101, E2E-0201); the redirects of a guest and a student from `/admin` (E2E-0705, E2E-0711); the arrow keys, Home and End in the lesson tabs (E2E-1212 to E2E-1216); the 404 page of a draft course or chapter (E2E-1101, E2E-1103, E2E-1105); the busy button `Перевіряємо…` [Checking…] of a JavaScript run (E2E-0809); the accessible name of the dashboard's progress bar (the completion specs). The accessible names of form fields, tabs and buttons (F-119) have no tests of their own: the page objects find these elements by role and name, so the tests of every area check them.

## Test Scenarios

### 1. No response in the account forms

**Start:** `/sign-up` or `/sign-in`, as in the table · guest, with a registered student (`registeredStudent`)
**File:** `tests/e2e/interface/network-errors-account.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** "gets no response" means that the browser's request to the path is aborted until the step that restores it. The aborted request logs a console error (`net::ERR_FAILED`): add it to `ignoredConsoleErrors`.

#### 1.1. An account form keeps its input after a network error and can be sent again (data-driven)

**Setup:** for the sign-up row, new unregistered credentials; the account it creates is registered for cleanup.

**Steps:**

1. Open the route from the table and fill its form: new credentials with the name `Мережа Тест` on `/sign-up`, the registered student's `Email` and `Пароль` [Password] on `/sign-in`
2. Make the request from the table get no response, and click the button from the table in the form
    - expect: the form's alert is `Помилка мережі` [Network error]
    - expect: the button is enabled and has the same name
    - expect: every field still has the entered value
    - expect: the URL is still the route from the table
3. Restore the network and click the button again
    - expect: the URL is `/dashboard`

| ID       | Priority | Scenario name                              | Route      | Request                  | Button                      | Implemented |
| -------- | -------- | ------------------------------------------ | ---------- | ------------------------ | --------------------------- | ----------- |
| E2E-1901 | P2       | Sign-up keeps the input on a network error | `/sign-up` | `POST /api/auth/sign-up` | `Зареєструватися` [Sign up] | yes         |
| E2E-1902 | P2       | Sign-in keeps the input on a network error | `/sign-in` | `POST /api/auth/sign-in` | `Увійти` [Sign in]          | yes         |

### 2. No response on the course page

**Start:** `/courses/<courseId>` · new student (`signedInStudent`)
**File:** `tests/e2e/interface/network-errors-course.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** "gets no response" means that the request to the path is aborted until it is restored; ignore its console error `net::ERR_FAILED`.

#### 2.1. A button of the course page works again after a network error (data-driven)

**Setup:** a published course with one published chapter, created through the API; the student isn't enrolled.

**Steps:**

1. Open the course page
    - expect: the button from the table is visible
2. Make the request from the table get no response, and click the button
    - expect: the alert in the place from the table is `Помилка мережі`
    - expect: the button is enabled
    - expect: the URL is still the course page
3. Restore the network and click the button again
    - expect: the result from the table

| ID       | Priority | Scenario name                                | Button                           | Request                              | Place      | Result after the retry                          | Implemented |
| -------- | -------- | -------------------------------------------- | -------------------------------- | ------------------------------------ | ---------- | ----------------------------------------------- | ----------- |
| E2E-1903 | P2       | Enrolment can be repeated on a network error | `Записатися на курс` [Enrol]     | `POST /api/courses/:courseId/enroll` | `main`     | the link `Перейти до навчання` [Go to learning] | yes         |
| E2E-1904 | P2       | Sign-out can be repeated on a network error  | `Вийти` [Sign out] in the header | `POST /api/auth/sign-out`            | the header | the URL is `/sign-in`                           | yes         |

### 3. No response in the lesson

**Start:** `/learn/:courseId/:chapterId` · new student (`signedInStudent`)
**File:** `tests/e2e/interface/network-errors-lesson.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** abort only the request from the table, never the whole network: a JavaScript run needs `/code-runner.html`. Ignore the console error `net::ERR_FAILED`.

#### 3.1. A lesson action keeps the student's work after a network error (data-driven)

**Setup:** through the API, a published course with one published chapter that has the homework `Завдання`, the quiz `Квіз` (options `Так`, `Ні`, answer 0) and the JavaScript exercise `Сума` (starter `function solve(a, b) {}`, tests `[{"input":[2,3],"expected":5}]`); the student is enrolled.

**Steps:**

1. Open the lesson and the tab from the table, and do the input from the table
2. Make the request from the table get no response, and click the button from the table
    - expect: the alert in the tab panel (in the exercise card for the two exercises) is `Помилка мережі`
    - expect: the button is enabled and has the same name
    - expect: the input from the table is still there
    - expect: the result from the table isn't shown
3. Restore the network and click the button again
    - expect: the result from the table
    - expect: there is no alert with `Помилка мережі`

| ID       | Priority | Scenario name                                | Tab        | Input                                                                                                | Button                                  | Request                   | Result after the retry                        | Implemented |
| -------- | -------- | -------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------- | --------------------------------------------- | ----------- |
| E2E-1905 | P1       | Homework answer survives a network error     | `ДЗ`       | type `Моя відповідь` in the textbox `Відповідь або посилання` [Answer or link]                       | `Надіслати роботу` [Send work]          | `…/homework`              | `Очікує перевірки` [Waiting for review]       | yes         |
| E2E-1906 | P1       | JavaScript code survives a network error     | `Вправи`   | replace the code of `Сума` in the textbox `JavaScript` with `function solve(a, b) { return a + b; }` | `Запустити тести` [Run tests]           | `…/exercises/:id/attempt` | the card's status is `✓ Тест 1`               | yes         |
| E2E-1907 | P1       | Quiz choice survives a network error         | `Вправи`   | choose the radio `Так` in `Квіз`                                                                     | `Перевірити відповідь` [Check answer]   | `…/exercises/:id/attempt` | the card's status is `✓ Правильно!` [Correct] | yes         |
| E2E-1908 | P2       | Read mark can be repeated on a network error | `Конспект` | none                                                                                                 | `Позначити як прочитане` [Mark as read] | `…/progress`              | `✓ Конспект прочитано` [Notes read]           | yes         |

### 4. No response in the admin forms

**Start:** `/admin/courses` or a page of the test's course, as in the table · seeded admin (`signedInAs`)
**File:** `tests/e2e/interface/network-errors-admin.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** `…` in a request stands for `/api/courses/:courseId` (with `/chapters/:chapterId` before `/exercises`). Every test creates through the API a published course with the chapters `Перший` (homework `Завдання`, quizzes `Квіз` and `Друга вправа`) and `Другий`, uploads the file `notes.txt`, enrols a new student who sends the homework `Моя відповідь`, and registers another student who isn't enrolled. Courses created in the UI are registered for cleanup. "Gets no response" means that the request is aborted until it is restored; ignore its console error `net::ERR_FAILED`. Delete buttons open a native confirm, which is accepted both times.

#### 4.1. An admin form keeps its input after a network error and can be sent again (data-driven)

**Steps:**

1. Open the page from the table and do the input from the table
2. Make the request from the table get no response, and click the button from the table
    - expect: the form's alert is `Помилка мережі`
    - expect: the button is enabled and has the same name
    - expect: the input from the table is still there (for the file: the file is still chosen)
3. Restore the network and click the button again
    - expect: the result from the table

| ID       | Priority | Scenario name                                        | Page                         | Input                                                                                                                                | Button                              | Result after the retry                                                         | Request                                | Implemented |
| -------- | -------- | ---------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------- | ----------- |
| E2E-1909 | P2       | New course form keeps the input on a network error   | `/admin/courses`             | a unique title in `Назва курсу` [Course title]                                                                                       | `Створити курс` [Create course]     | the URL is `/admin/courses/<id>`, the level 1 heading is the title             | `POST /api/courses`                    | yes         |
| E2E-1910 | P2       | Chapter form keeps the input on a network error      | the chapter page of `Перший` | `Новий конспект` in `Конспект (Markdown)` [Notes]                                                                                    | `Зберегти розділ` [Save chapter]    | the form's status is `Збережено` [Saved]                                       | `PATCH …/chapters/:chapterId`          | yes         |
| E2E-1911 | P2       | New exercise form keeps the input on a network error | the chapter page of `Перший` | open `Нова вправа` [New exercise]; `Третя` in `Назва вправи` [Exercise title], `Умова` in `Умова` [Task]                             | `Додати вправу` [Add exercise]      | the heading `Вправи (3)` [Exercises]                                           | `POST …/chapters/:chapterId/exercises` | yes         |
| E2E-1912 | P2       | Homework review keeps the input on a network error   | the course page              | open the student's row in `Домашні роботи` [Homework]; `Рішення` [Decision] `Зараховано` [Accepted], `Добре` in `Коментар` [Comment] | `Зберегти перевірку` [Save review]  | the form's status is `Збережено`; the row reads `<name> · Перший · Зараховано` | `PATCH …/reviews/:submissionId`        | yes         |
| E2E-1913 | P2       | Upload form keeps the file on a network error        | the course page              | choose `second.txt` in `Файл до 5 MB` [File up to 5 MB]                                                                              | `Додати файл` [Add file]            | the link `second.txt` is listed and no file is chosen                          | `POST …/attachments`                   | yes         |
| E2E-1914 | P3       | Course settings keep the input on a network error    | the course page              | `Новий опис` in `Опис курсу (Markdown)` [Description]                                                                                | `Зберегти курс` [Save course]       | the form's status is `Збережено`                                               | `PATCH /api/courses/:courseId`         | yes         |
| E2E-1915 | P3       | New chapter form keeps the input on a network error  | the course page              | open `Новий розділ` [New chapter]; `Третій` in `Назва розділу` [Chapter title]                                                       | `Створити розділ` [Create chapter]  | the URL is a chapter page, the level 1 heading is `Третій`                     | `POST …/chapters`                      | yes         |
| E2E-1916 | P3       | Exercise editor keeps the input on a network error   | the chapter page of `Перший` | open `Квіз · Тест`; `Квіз 2` in `Назва вправи`                                                                                       | `Зберегти вправу` [Save exercise]   | the form's status is `Збережено`; the block reads `Квіз 2 · Тест`              | `PATCH …/exercises/:exerciseId`        | yes         |
| E2E-1917 | P3       | Participant form keeps the e-mail on a network error | the course page              | the other student's e-mail in `Email студента` [Student e-mail]                                                                      | `Додати учасника` [Add participant] | the heading `Учасники (2)` [Participants]; the form's status is `Збережено`    | `POST …/students`                      | yes         |

#### 4.2. A delete that gets no response deletes nothing and can be repeated (data-driven)

**Steps:**

1. Open the page from the table
    - expect: the item from the table is there
2. Make the request from the table get no response, click the button from the table and accept the confirm
    - expect: the alert by the button is `Помилка мережі`
    - expect: the button is enabled
    - expect: the item from the table is still there
3. Restore the network, click the button again and accept the confirm
    - expect: the result from the table

| ID       | Priority | Scenario name                                      | Page                         | Item                               | Button                                                                | Result after the retry                                   | Request                          | Implemented |
| -------- | -------- | -------------------------------------------------- | ---------------------------- | ---------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------- | ----------- |
| E2E-1918 | P2       | Course delete can be repeated on a network error   | the course page              | the level 1 heading with the title | `Видалити курс` [Delete course]                                       | the URL is `/admin/courses`, and the course isn't listed | `DELETE /api/courses/:courseId`  | yes         |
| E2E-1919 | P3       | Chapter delete can be repeated on a network error  | the chapter page of `Другий` | the level 1 heading `Другий`       | `Видалити розділ` [Delete chapter]                                    | the URL is the course page, and `Другий` isn't listed    | `DELETE …/chapters/:chapterId`   | yes         |
| E2E-1920 | P3       | Exercise delete can be repeated on a network error | the chapter page of `Перший` | the heading `Вправи (2)`           | `Видалити вправу` [Delete exercise] in the opened block `Квіз · Тест` | the heading `Вправи (1)`                                 | `DELETE …/exercises/:exerciseId` | yes         |
| E2E-1921 | P3       | File delete can be repeated on a network error     | the course page              | the link `notes.txt`               | `Видалити файл` [Delete file]                                         | there is no link `notes.txt`                             | `DELETE …/attachments/:fileId`   | yes         |
| E2E-1922 | P3       | Revoking can be repeated on a network error        | the course page              | the heading `Учасники (1)`         | `Відкликати доступ` [Revoke access]                                   | the heading `Учасники (0)`                               | `DELETE …/students`              | yes         |

#### 4.3. A reorder that gets no response keeps the order and can be repeated (data-driven)

**Steps:**

1. Open the page from the table
    - expect: the items are in the first order from the table
2. Make the request from the table get no response, and click the button from the table
    - expect: the alert by the button is `Помилка мережі`
    - expect: the button is enabled
    - expect: the items are still in the first order
3. Restore the network and click the button again
    - expect: the items are in the order after the retry

| ID       | Priority | Scenario name                                       | Page                         | Button     | First order            | Order after the retry  | Request                    | Implemented |
| -------- | -------- | --------------------------------------------------- | ---------------------------- | ---------- | ---------------------- | ---------------------- | -------------------------- | ----------- |
| E2E-1923 | P3       | Chapter reorder can be repeated on a network error  | the course page              | `↓ Перший` | `Перший`, `Другий`     | `Другий`, `Перший`     | `POST …/chapters/reorder`  | yes         |
| E2E-1924 | P3       | Exercise reorder can be repeated on a network error | the chapter page of `Перший` | `↓ Квіз`   | `Квіз`, `Друга вправа` | `Друга вправа`, `Квіз` | `POST …/exercises/reorder` | yes         |

### 5. A busy account form

**Start:** `/sign-up` or `/sign-in`, as in the table · guest, with a registered student (`registeredStudent`)
**File:** `tests/e2e/interface/busy-account.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** the answer to the request is held with `holdResponses`, and the sent requests are counted with `apiRequests`.

#### 5.1. An account form can't be sent twice while its request runs (data-driven)

**Setup:** for the sign-up row, new unregistered credentials; the account it creates is registered for cleanup.

**Steps:**

1. Open the route from the table and fill its form
2. Hold the answer to the request and click the button in the form
    - expect: the form's button reads `Зачекайте…` [Please wait…] and is disabled
3. Click the disabled button again (forced click) and press Enter in `Пароль`
4. Release the answer
    - expect: the URL is `/dashboard`
    - expect: the request from the table was sent exactly once

| ID       | Priority | Scenario name                    | Route      | Request                  | Implemented |
| -------- | -------- | -------------------------------- | ---------- | ------------------------ | ----------- |
| E2E-1925 | P2       | A running sign-up isn't repeated | `/sign-up` | `POST /api/auth/sign-up` | yes         |
| E2E-1926 | P2       | A running sign-in isn't repeated | `/sign-in` | `POST /api/auth/sign-in` | yes         |

### 6. A busy lesson action

**Start:** `/learn/:courseId/:chapterId` · new student (`signedInStudent`)
**File:** `tests/e2e/interface/busy-lesson.spec.ts`
**Tags:** `@e2e`, `@interface`

#### 6.1. A lesson action can't be sent twice while its request runs (data-driven)

**Setup:** through the API, a published course with one published chapter that has the homework `Завдання` and the quiz `Квіз` (options `Так`, `Ні`, answer 0); the student is enrolled.

**Steps:**

1. Open the lesson and the tab from the table, and do the input from the table
2. Hold the answer to the request and click the button from the table
    - expect: the button reads the busy text and is disabled
3. Click the disabled button again (forced click)
4. Release the answer
    - expect: the result from the table
    - expect: the request was sent exactly once

| ID       | Priority | Scenario name                                | Tab        | Input                                                         | Button                   | Busy text      | Request                   | Result                 | Implemented |
| -------- | -------- | -------------------------------------------- | ---------- | ------------------------------------------------------------- | ------------------------ | -------------- | ------------------------- | ---------------------- | ----------- |
| E2E-1927 | P2       | A running homework submission isn't repeated | `ДЗ`       | type `Моя відповідь` in the textbox `Відповідь або посилання` | `Надіслати роботу`       | `Зачекайте…`   | `…/homework`              | `Очікує перевірки`     | yes         |
| E2E-1928 | P2       | A running quiz check isn't repeated          | `Вправи`   | choose the radio `Так`                                        | `Перевірити відповідь`   | `Перевіряємо…` | `…/exercises/:id/attempt` | `✓ Правильно!`         | yes         |
| E2E-1929 | P3       | A running read mark isn't repeated           | `Конспект` | none                                                          | `Позначити як прочитане` | `Зачекайте…`   | `…/progress`              | `✓ Конспект прочитано` | yes         |

### 7. A busy admin form

**Start:** `/admin/courses` or the test's course page, as in the scenario · seeded admin (`signedInAs`)
**File:** `tests/e2e/interface/busy-admin.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** the ID of a new course isn't known before the click, so its page is held by a pattern. `/admin/courses` also loads the pages of listed courses in advance: they match the pattern too, so don't count the held requests.

#### 7.1. An admin form can't be sent twice while its request runs (data-driven)

**Setup:** the course created in the UI is registered for cleanup.

**Steps:**

1. Open the page from the table and do the input from the table
2. Hold the answer to the request and click the button from the table
    - expect: the button reads the busy text and is disabled
3. Click the disabled button again (forced click)
4. Release the answer
    - expect: the result from the table
    - expect: the request was sent exactly once

| ID       | Priority | Scenario name                      | Page             | Input                           | Button          | Busy text    | Request             | Result                           | Implemented |
| -------- | -------- | ---------------------------------- | ---------------- | ------------------------------- | --------------- | ------------ | ------------------- | -------------------------------- | ----------- |
| E2E-1930 | P2       | A running course isn't added twice | `/admin/courses` | a unique title in `Назва курсу` | `Створити курс` | `Зачекайте…` | `POST /api/courses` | the URL is `/admin/courses/<id>` | yes         |

#### 7.2. [E2E-1931] A running upload isn't repeated

**Priority:** P2
**Implemented:** yes
**Possible bug:** B21: the button is disabled but keeps the text `Додати файл`.
**Setup:** a course without chapters, created through the API.

**Steps:**

1. Open the course page and choose `second.txt` in `Файл до 5 MB`
2. Hold the answer to `POST /api/courses/:courseId/attachments` and click `Додати файл` [Add file]
    - expect: the button is disabled
    - expect: the button reads `Зачекайте…`
3. Click the disabled button again (forced click)
4. Release the answer
    - expect: one link `second.txt` is listed
    - expect: the request was sent exactly once

#### 7.3. [E2E-1970] A new course can't be added twice before its page opens

**Priority:** P2
**Implemented:** yes
**Possible bug:** B18: the button is enabled again after the answer, before the course's page opens.
**Setup:** the course created in the UI is registered for cleanup right after the answer, before the checks.

**Steps:**

1. Open `/admin/courses` and type a unique title in `Назва курсу`
2. Hold the requests for the new course's page, `/admin/courses/<id>`, click `Створити курс` and wait for the answer to `POST /api/courses`
    - expect: the URL is still `/admin/courses`
    - expect: the form's button reads `Зачекайте…` and is disabled
3. Click the disabled button again (forced click)
4. Release the page
    - expect: the URL is `/admin/courses/<id>`
    - expect: `POST /api/courses` was sent exactly once

### 8. Signing in with the keyboard

**Start:** `/sign-in` · guest, with a registered student (`registeredStudent`)
**File:** `tests/e2e/interface/keyboard-sign-in.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** only the keyboard is used: no clicks and no `fill`. "Press Tab until" needs a page-object helper with a bounded number of presses, because tests have no loops.

#### 8.1. [E2E-1932] Student signs in with the keyboard only

**Priority:** P1
**Implemented:** yes

**Steps:**

1. Open `/sign-in`, press Tab until the textbox `Email` has the focus, and type the student's e-mail
2. Press Tab
    - expect: the field `Пароль` has the focus
3. Type the password and press Tab
    - expect: the button `Увійти` in the form has the focus
4. Press Enter
    - expect: the URL is `/dashboard`
    - expect: the level 1 heading is `Моє навчання` [My learning]

#### 8.2. [E2E-1933] The skip link moves the keyboard past the header

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open `/sign-in`
    - expect: the link `До вмісту` [Skip to content] isn't in the viewport
2. Press Tab
    - expect: the link `До вмісту` has the focus and is in the viewport
3. Press Enter
    - expect: the URL is `/sign-in#main`
4. Press Tab
    - expect: the textbox `Email` has the focus

### 9. Studying with the keyboard

**Start:** `/dashboard` · new student (`signedInStudent`)
**File:** `tests/e2e/interface/keyboard-lesson.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** only the keyboard is used: no clicks and no `check`. "Press Tab until" needs a page-object helper with a bounded number of presses.

#### 9.1. [E2E-1934] Student moves through a lesson and answers a quiz with the keyboard only

**Priority:** P1
**Implemented:** yes
**Setup:** through the API, a published course with the chapters `Перший розділ` (quiz `Квіз`, options `Так`, `Ні`, answer 1) and `Другий розділ`; the student is enrolled.

**Steps:**

1. Open the dashboard, press Tab until the link `Продовжити →` [Continue] has the focus, and press Enter
    - expect: the level 1 heading is `Перший розділ`
2. Press Tab until the button `Позначити як прочитане` has the focus, and press Enter
    - expect: `✓ Конспект прочитано` is visible
3. Press Tab until the link `Наступний розділ →` [Next chapter] has the focus, and press Enter
    - expect: the level 1 heading is `Другий розділ`
4. Press Tab until the link `1. Перший розділ` in the chapter list has the focus, and press Enter
    - expect: the level 1 heading is `Перший розділ`
5. Press Tab until the tab `Конспект` has the focus, press End and then Enter
    - expect: the tab `Вправи` [Exercises] is selected
6. Press Tab until the radio `Так` has the focus, and press ArrowDown
    - expect: the radio `Ні` is checked
7. Press Tab until the button `Перевірити відповідь` has the focus, and press Enter
    - expect: the card's status is `✓ Правильно!`

### 10. The student's main flow at phone width

**Start:** `/sign-up` · guest, viewport 390 × 844 (`test.use`)
**File:** `tests/e2e/interface/phone-flow.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** "fits the screen" means that the document's `scrollWidth` isn't larger than its `clientWidth`.

#### 10.1. [E2E-1942] A new student completes a course on a phone

**Priority:** P1
**Implemented:** yes
**Setup:** a published course with one published chapter and the quiz `Квіз` (options `Так`, `Ні`, answer 0), created through the API. The account created in the UI is registered for cleanup.

**Steps:**

1. Open `/sign-up` and sign up with new credentials
    - expect: the URL is `/dashboard`, and the page fits the screen
2. Click the header link `Курси` [Courses], search for the course's title and click `Відкрити →` [Open]
    - expect: the level 1 heading is the title, and the page fits the screen
3. Click `Записатися на курс`, then `Перейти до навчання`
    - expect: the lesson is open and fits the screen
4. Click `Позначити як прочитане`, open the tab `Вправи`, choose `Так` and click `Перевірити відповідь`
    - expect: the card's status is `✓ Правильно!`
5. Click `До результатів →` [To results]
    - expect: the course's card has `Завершено` [Completed] and `100%`, and the page fits the screen

### 11. Public pages at phone width

**Start:** as in the table · guest, viewport 390 × 844 (`test.use`)
**File:** `tests/e2e/interface/phone-public.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** "fits the screen" means that the document's `scrollWidth` isn't larger than its `clientWidth`. Always filter the catalog by the test's own title: other tests' courses are in it. The 404 row logs a console error: ignore it.

#### 11.1. A public page fits a phone and its header links are reachable (data-driven)

**Setup:** a published course with one published chapter, created through the API.

**Steps:**

1. Open the page from the table
    - expect: the page's level 1 heading from the table is visible
    - expect: the page fits the screen
    - expect: the header's brand link `dojo` and the links `Курси`, `Увійти` and `Зареєструватися` are entirely in the viewport

| ID       | Priority | Scenario name             | Page                  | Level 1 heading                                | Implemented |
| -------- | -------- | ------------------------- | --------------------- | ---------------------------------------------- | ----------- |
| E2E-1943 | P2       | Catalog fits a phone      | `/courses?q=<title>`  | `Курси`                                        | yes         |
| E2E-1944 | P2       | Course page fits a phone  | `/courses/<courseId>` | the title                                      | yes         |
| E2E-1945 | P2       | Sign-in page fits a phone | `/sign-in`            | `Увійти до навчання` [Sign in to learn]        | yes         |
| E2E-1946 | P3       | Sign-up page fits a phone | `/sign-up`            | `Створити обліковий запис` [Create an account] | yes         |
| E2E-1947 | P3       | 404 page fits a phone     | `/nope`               | `Сторінку не знайдено` [Page not found]        | yes         |

#### 11.2. [E2E-1971] A long word in a course title doesn't widen the page

**Priority:** P3
**Implemented:** yes
**Possible bug:** B19: the page scrolls sideways.
**Setup:** a published course titled with 40 × `щ`, created through the API.

**Steps:**

1. Open the course page `/courses/<courseId>`
    - expect: the level 1 heading is the title
    - expect: the page fits the screen

### 12. The lesson at phone width

**Start:** `/learn/:courseId/:chapterId` · new student (`signedInStudent`), viewport 390 × 844 (`test.use`)
**File:** `tests/e2e/interface/phone-lesson.spec.ts`
**Tags:** `@e2e`, `@interface`

#### 12.1. [E2E-1948] Every lesson tab fits a phone

**Priority:** P2
**Implemented:** yes
**Setup:** through the API, a published course with one published chapter that has notes, the video `https://video.example.test/a.mp4`, homework, a quiz and a JavaScript exercise, and the file `notes.txt`; the student is enrolled. The video host is stubbed.

**Steps:**

1. Open the lesson
    - expect: the page fits the screen (`scrollWidth` isn't larger than `clientWidth`)
    - expect: the header's brand link, the links `Курси` and `Моє навчання` and the button `Вийти` are entirely in the viewport
    - expect: the link `notes.txt ↓` is visible
2. Open the tabs `Відео`, `ДЗ` and `Вправи`, one step each
    - expect: the page fits the screen on every tab

#### 12.2. [E2E-1972] A long file name doesn't widen the lesson

**Priority:** P3
**Implemented:** yes
**Possible bug:** B19: the page scrolls sideways.
**Setup:** through the API, a published course with one published chapter and a file named 56 × `a` and `.txt`; the student is enrolled.

**Steps:**

1. Open the lesson
    - expect: the link `<file name> ↓` is visible
    - expect: the page fits the screen (`scrollWidth` isn't larger than `clientWidth`)

### 13. Admin pages at phone width

**Start:** as in the table · seeded admin (`signedInAs`), viewport 390 × 844 (`test.use`)
**File:** `tests/e2e/interface/phone-admin.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** `/admin/courses` isn't checked for width: it lists other tests' courses. The header doesn't stick at this width: scroll back to the top before the check of its links.

#### 13.1. An admin page fits a phone and its header links are reachable (data-driven)

**Setup:** through the API, a published course with one published chapter and one quiz, and the file `notes.txt`; a new student is enrolled and has sent homework.

**Steps:**

1. Open the page from the table and all its collapsed blocks
    - expect: the document's `scrollWidth` isn't larger than its `clientWidth`
    - expect: the header's brand link, the links `Курси`, `Моє навчання` and `Керування курсами` [Course management] and the button `Вийти` are entirely in the viewport

| ID       | Priority | Scenario name                  | Page             | Implemented |
| -------- | -------- | ------------------------------ | ---------------- | ----------- |
| E2E-1949 | P3       | Admin course page fits a phone | the course page  | yes         |
| E2E-1950 | P3       | Chapter editor fits a phone    | the chapter page | yes         |

### 14. Missing pages for a guest

**Start:** as in the table · guest
**File:** `tests/e2e/interface/not-found-guest.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** the browser logs the 404 as a console error: add it to `ignoredConsoleErrors`.

#### 14.1. A guest gets the 404 page with a way to the catalog (data-driven)

**Steps:**

1. Open the address
    - expect: the response status is 404
    - expect: the level 1 heading is `Сторінку не знайдено`
2. Click `Повернутися до курсів →` [Back to courses]
    - expect: the URL is `/courses`, and the level 1 heading is `Курси`

| ID       | Priority | Scenario name                    | Address               | Implemented |
| -------- | -------- | -------------------------------- | --------------------- | ----------- |
| E2E-1951 | P2       | An unknown address shows the 404 | `/nope`               | yes         |
| E2E-1952 | P2       | A missing course shows the 404   | `/courses/unknown-id` | yes         |

### 15. Missing lessons for a student

**Start:** `/learn/…`, as in the scenario · new student (`signedInStudent`)
**File:** `tests/e2e/interface/not-found-student.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** the browser logs a 404 as a console error: add it to `ignoredConsoleErrors`.

#### 15.1. A missing lesson shows the 404 page to an enrolled student (data-driven)

**Setup:** a published course with one published chapter, created through the API; the student is enrolled.

**Steps:**

1. Open the address
    - expect: the response status is 404
    - expect: the level 1 heading is `Сторінку не знайдено`
2. Click `Повернутися до курсів →`
    - expect: the URL is `/courses`

| ID       | Priority | Scenario name                              | Address                         | Implemented |
| -------- | -------- | ------------------------------------------ | ------------------------------- | ----------- |
| E2E-1953 | P2       | A missing chapter shows the 404            | `/learn/<courseId>/unknown-id`  | yes         |
| E2E-1954 | P3       | A lesson of a missing course shows the 404 | `/learn/unknown-id/<chapterId>` | yes         |

#### 15.2. [E2E-1955] A student who isn't enrolled is sent to the catalog from a missing chapter

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open `/learn/demo-playwright/unknown-id`
    - expect: the URL is `/courses`, and the level 1 heading is `Курси`

### 16. Missing pages for the admin

**Start:** as in the table · seeded admin (`signedInAs`)
**File:** `tests/e2e/interface/not-found-admin.spec.ts`
**Tags:** `@e2e`, `@interface`
**Notes:** the browser logs the 404 as a console error: add it to `ignoredConsoleErrors`.

#### 16.1. A missing course or chapter shows the admin the 404 page (data-driven)

**Setup:** a published course without chapters, created through the API.

**Steps:**

1. Open the address
    - expect: the response status is 404
    - expect: the level 1 heading is `Сторінку не знайдено`
2. Click `Повернутися до курсів →`
    - expect: the URL is `/courses`

| ID       | Priority | Scenario name                                 | Address                                         | Implemented |
| -------- | -------- | --------------------------------------------- | ----------------------------------------------- | ----------- |
| E2E-1956 | P3       | A missing course has no admin page            | `/admin/courses/unknown-id`                     | yes         |
| E2E-1957 | P3       | A missing chapter has no admin page           | `/admin/courses/<courseId>/chapters/unknown-id` | yes         |
| E2E-1958 | P3       | A missing chapter has no lesson for the admin | `/learn/<courseId>/unknown-id`                  | yes         |

### 17. Header links of a guest

**Start:** `/courses/demo-playwright` · guest
**File:** `tests/e2e/interface/header-guest.spec.ts`
**Tags:** `@e2e`, `@interface`

#### 17.1. A guest's header link opens the catalog (data-driven)

**Steps:**

1. Open the course page
    - expect: the level 1 heading is `Перші кроки в автоматизації`
2. Click the header link from the table
    - expect: the URL is `/courses`, and the level 1 heading is `Курси`

| ID       | Priority | Scenario name                        | Link             | Implemented |
| -------- | -------- | ------------------------------------ | ---------------- | ----------- |
| E2E-1959 | P2       | Guest opens the catalog by `Курси`   | `Курси`          | yes         |
| E2E-1960 | P3       | Guest opens the catalog by the brand | the brand `dojo` | yes         |

#### 17.2. [E2E-1975] The header navigation has an accessible name

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Open the course page
    - expect: the header has a navigation named `Головна навігація` [Main navigation]
    - expect: the link `Курси` is in it

### 18. The start address

**Start:** `/` · guest
**File:** `tests/e2e/interface/start-address.spec.ts`
**Tags:** `@e2e`, `@interface`

#### 18.1. [E2E-1961] The start address opens the catalog

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open `/`
    - expect: the URL is `/courses`
    - expect: the level 1 heading is `Курси`

### 19. Header links of a student

**Start:** `/courses/demo-playwright` · new student (`signedInStudent`)
**File:** `tests/e2e/interface/header-student.spec.ts`
**Tags:** `@e2e`, `@interface`

#### 19.1. [E2E-1962] Student opens the dashboard by the header

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open the course page
    - expect: the level 1 heading is `Перші кроки в автоматизації`
2. Click the header link `Моє навчання`
    - expect: the URL is `/dashboard`, and the level 1 heading is `Моє навчання`

### 20. Header links of the admin

**Start:** `/courses/demo-playwright` · seeded admin (`signedInAs`)
**File:** `tests/e2e/interface/header-admin.spec.ts`
**Tags:** `@e2e`, `@interface`

#### 20.1. [E2E-1965] Admin opens course management by the header

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open the course page
    - expect: the level 1 heading is `Перші кроки в автоматизації`
2. Click the header link `Керування курсами`
    - expect: the URL is `/admin/courses`, and the level 1 heading is `Керування курсами`

### 21. The admin's start address

**Start:** `/admin` · seeded admin (`signedInAs`)
**File:** `tests/e2e/interface/admin-address.spec.ts`
**Tags:** `@e2e`, `@interface`

#### 21.1. [E2E-1969] `/admin` opens course management for the admin

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open `/admin`
    - expect: the URL is `/admin/courses`
    - expect: the level 1 heading is `Керування курсами`

### 22. The focus after a button is pressed

**Start:** `/learn/:courseId/:chapterId` · new student (`signedInStudent`)
**File:** `tests/e2e/interface/keyboard-focus.spec.ts`
**Tags:** `@e2e`, `@interface`

#### 22.1. A pressed button keeps the focus after its action (data-driven)

**Possible bug:** B20: the focus is on the page body.
**Setup:** through the API, a published course with one published chapter and the quiz `Квіз` (options `Так`, `Ні`, answer 0); the student is enrolled.

**Steps:**

1. Open the lesson and the tab from the table, and do the input from the table
2. Press Enter on the button from the table
    - expect: the result from the table
    - expect: the button after the action has the focus

| ID       | Priority | Scenario name                                    | Tab        | Input                  | Button                   | Result                 | Button after the action                              | Implemented |
| -------- | -------- | ------------------------------------------------ | ---------- | ---------------------- | ------------------------ | ---------------------- | ---------------------------------------------------- | ----------- |
| E2E-1973 | P2       | The focus stays on the button after a quiz check | `Вправи`   | choose the radio `Так` | `Перевірити відповідь`   | `✓ Правильно!`         | `Перевірити відповідь`                               | yes         |
| E2E-1974 | P2       | The focus stays on the button after a read mark  | `Конспект` | none                   | `Позначити як прочитане` | `✓ Конспект прочитано` | `Скасувати позначку прочитання` [Undo the read mark] | yes         |

## Findings

Decided by the user on 2026-12-28. The app's docs describe all of it since commit `aec1b89`: `lms.md` §Надсилання форм, §Навігація і доступність and §Доступ до сторінок.

### Possible app bugs

All four are confirmed and in `known-issues.md`.

- **B18:** a form that opens another page enables its button before that page opens, so a second click creates a second course (E2E-1970).
- **B19:** very long words without spaces make pages scroll sideways at 390 px (E2E-1971, E2E-1972).
- **B20:** the focus is lost from a button that stays on the page (E2E-1973, E2E-1974).
- **B21:** `Додати файл` is disabled during the upload but doesn't show `Зачекайте…` (E2E-1931).

### Corrections for `dojo-lms-business-context`

- None left: `flows.md` §On every page and `known-issues.md` were updated on 2026-12-28.

### Decisions

- **Busy forms (F-116):** every form shows `Зачекайте…` and sends one request. The seven forms and buttons in groups 5 to 7 stand for all others, which share their code, except the upload.
- **Focus (F-118):** the rule covers only buttons that stay on the page. Chapter links and buttons that disappear, such as `Надіслати роботу`, aren't defined.
- **Keyboard (F-118):** the skip link and the order `Email`, `Пароль`, `Увійти` are documented.
- **Accessible names (F-119):** the lesson's chapter list stays an unnamed side block with the heading `Розділи`. Only the header navigation gets its own test (E2E-1975), because no other test finds it by its name.
- **Phone (F-120):** only 390 px, no sideways scrolling, and every header link and button entirely on the screen. The hidden user name isn't checked. `/admin/courses` isn't checked, because it lists the courses of parallel tests.
- **404 page (F-121):** one page for every address that doesn't exist, with the status, heading and link. Redirects come first.
- **Header (F-122):** each link is tested once, because the links that several roles see are the same code. That is why E2E-1963, E2E-1964 and E2E-1966 to E2E-1968 aren't used. E2E-1935 to E2E-1941 aren't used because of the decision on F-119.

### Open questions

- None.
