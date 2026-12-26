# Access Control Test Plan

## Application Overview

Guests, students and the admin see and change different things. Lessons, course files and everything behind `/admin` are closed to the wrong visitor: pages redirect, the JSON API answers 401, 403 or 404, and every request other than GET and HEAD must come from the app's own `Origin`. A hole here exposes quiz answers and e-mails, or lets someone change courses and grades. Tests of other areas already cover: a guest who opens `/dashboard` (E2E-0209); an ended or invalid session (E2E-0302, E2E-0409, API-0405 to API-0408); that the public course page and API reveal no notes, video URL, homework or draft chapter (API-0601 to API-0604). Left to later runs: draft courses and draft chapters for students, participants, quiz and homework rules, file limits and the rest of the API contract.

## Test Scenarios

### 1. Every endpoint rejects the wrong sender

**Start:** API · all endpoints that need a session or change data
**File:** `tests/api/access-control/endpoint-access.spec.ts`
**Tags:** `@api`, `@access-control`
**Notes:** the "target course", "course state" and requests R01 to R26 below are used by scenarios 1.1 to 1.4. Each test builds its own target course.
`BaseController.send` adds the app's own `Origin` to every request except GET: override it with `headers: { Origin: "https://evil.example" }`, or remove it with `headers: { Origin: undefined }`.
Sign up the outsider and the learner one after the other, never in parallel: the app checks at most 2 passwords at once and answers 429 to the rest, and tests run in 2 workers.

**Target course**, created through the API:

1. The admin creates a published course with a unique title, then the published chapters `Перший розділ` (`<chapterId>`; notes `Notes`, homework `Домашнє завдання`) and `Другий розділ` (`<secondChapterId>`).
2. In the first chapter the admin creates a quiz `Квіз` (`<quizId>`; prompt `Оберіть А`, options `А`, `Б`, answer `0`) and then a code exercise `Код` (`<codeId>`; prompt `Поверніть вхід`, starter `function solve(a) {}`, tests `[{"input":[1],"expected":1}]`).
3. The admin uploads a file with a unique name ending in `.txt` (`<fileName>`, `<fileId>`), content `material`, as multipart field `file`.
4. A second new student, the "learner" (`<learnerId>`, `<learnerEmail>`, registered for cleanup), signs up, enrols and sends the homework `Перша відповідь`. `<submissionId>` is `submission.id` in the learner's `GET …/chapters/<chapterId>`. The learner doesn't mark the chapter as read or answer an exercise.
5. The admin reviews it: `PATCH …/reviews/<submissionId>` with `{"status":"REVISION","feedback":"Доповни відповідь"}`. So R26 and R09 are valid requests.

The "outsider" (`<outsiderEmail>`) is the test's own new student (`studentApi`), never enrolled. `<newTitle>` and `<newFileName>` (ending in `.txt`) are unique values that nothing else uses.

**Course state** is read before the rejected request and again after it, and must be equal:

1. admin: `GET /api/admin/courses/<courseId>` and `GET /api/admin/courses/<courseId>/chapters/<chapterId>` (whole bodies)
2. learner: `GET /api/courses/<courseId>/chapters/<chapterId>` (status 200, whole body: `read` is `false`, the submission is `REVISION`, no exercise is passed)
3. outsider: `GET /api/courses/<courseId>` has `enrolled: false`
4. admin: `GET /api/courses/<courseId>/attachments/<fileId>` answers 200 with `material`
5. admin: the HTML of `GET /admin/courses/<courseId>` (status 200) contains `<fileName>` and not `<newFileName>`; there is no endpoint that lists files
6. admin: `GET /api/admin/courses` has no course titled `<newTitle>`

**Requests.** "Success" is the status that the allowed sender gets. Every request except GET has the app's own `Origin` unless the scenario says otherwise. JSON bodies go with `Content-Type: application/json`. Register the course that a successful R04 creates for cleanup.

| Key | Request                                                                        | Body                                                                                                          | Allowed sender | Success |
| --- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | -------------- | ------- |
| R01 | `GET /api/admin/courses`                                                       | none                                                                                                          | admin          | 200     |
| R02 | `GET /api/admin/courses/<courseId>`                                            | none                                                                                                          | admin          | 200     |
| R03 | `GET /api/admin/courses/<courseId>/chapters/<chapterId>`                       | none                                                                                                          | admin          | 200     |
| R04 | `POST /api/courses`                                                            | `{"title":"<newTitle>"}`                                                                                      | admin          | 201     |
| R05 | `PATCH /api/courses/<courseId>`                                                | `{"title":"<newTitle>","description":"x","category":"","published":false}`                                    | admin          | 200     |
| R06 | `DELETE /api/courses/<courseId>`                                               | none                                                                                                          | admin          | 200     |
| R07 | `POST /api/courses/<courseId>/students`                                        | `{"email":"<outsiderEmail>"}`                                                                                 | admin          | 200     |
| R08 | `DELETE /api/courses/<courseId>/students`                                      | `{"email":"<learnerEmail>"}`                                                                                  | admin          | 200     |
| R09 | `PATCH /api/courses/<courseId>/reviews/<submissionId>`                         | `{"status":"ACCEPTED","feedback":""}`                                                                         | admin          | 200     |
| R10 | `POST /api/courses/<courseId>/attachments`                                     | multipart, field `file`: `<newFileName>`, `text/plain`, content `rejected`                                    | admin          | 201     |
| R11 | `DELETE /api/courses/<courseId>/attachments/<fileId>`                          | none                                                                                                          | admin          | 200     |
| R12 | `POST /api/courses/<courseId>/chapters`                                        | `{"title":"Новий розділ"}`                                                                                    | admin          | 201     |
| R13 | `PATCH /api/courses/<courseId>/chapters/<chapterId>`                           | `{"title":"Змінений розділ","notes":"Changed","video_url":"","homework":"Домашнє завдання","published":true}` | admin          | 200     |
| R14 | `DELETE /api/courses/<courseId>/chapters/<chapterId>`                          | none                                                                                                          | admin          | 200     |
| R15 | `POST /api/courses/<courseId>/chapters/reorder`                                | `{"ids":["<secondChapterId>","<chapterId>"]}`                                                                 | admin          | 200     |
| R16 | `POST /api/courses/<courseId>/chapters/<chapterId>/exercises`                  | `{"title":"Нова вправа","kind":"QUIZ","prompt":"?","options":["1","2"],"answer":0}`                           | admin          | 201     |
| R17 | `PATCH /api/courses/<courseId>/chapters/<chapterId>/exercises/<quizId>`        | `{"title":"Змінений квіз","kind":"QUIZ","prompt":"?","options":["1","2"],"answer":1}`                         | admin          | 200     |
| R18 | `DELETE /api/courses/<courseId>/chapters/<chapterId>/exercises/<quizId>`       | none                                                                                                          | admin          | 200     |
| R19 | `POST /api/courses/<courseId>/chapters/<chapterId>/exercises/reorder`          | `{"ids":["<codeId>","<quizId>"]}`                                                                             | admin          | 200     |
| R20 | `DELETE /api/users/<learnerId>`                                                | none                                                                                                          | admin          | 200     |
| R21 | `POST /api/courses/<courseId>/enroll`                                          | none                                                                                                          | outsider       | 200     |
| R22 | `GET /api/courses/<courseId>/chapters/<chapterId>`                             | none                                                                                                          | learner        | 200     |
| R23 | `GET /api/courses/<courseId>/attachments/<fileId>`                             | none                                                                                                          | learner        | 200     |
| R24 | `POST /api/courses/<courseId>/chapters/<chapterId>/progress`                   | `{"done":true}`                                                                                               | learner        | 200     |
| R25 | `POST /api/courses/<courseId>/chapters/<chapterId>/exercises/<quizId>/attempt` | `{"answer":0}`                                                                                                | learner        | 200     |
| R26 | `POST /api/courses/<courseId>/chapters/<chapterId>/homework`                   | `{"content":"Друга відповідь"}`                                                                               | learner        | 200     |

#### 1.1. A guest gets 401 from every endpoint that needs a session (data-driven)

**Setup:** the target course.

**Steps:**

1. Send the request from the table as a guest
    - expect: status 401 and the body is exactly `{"error":"Увійдіть до облікового запису"}` [Sign in to your account]
2. Send the same request as its allowed sender
    - expect: the success status from the requests table

| ID       | Priority | Scenario name                      | Request | Implemented |
| -------- | -------- | ---------------------------------- | ------- | ----------- |
| API-0701 | P1       | Guest can't list all courses       | R01     | yes         |
| API-0702 | P1       | Guest can't read a course as admin | R02     | yes         |
| API-0703 | P1       | Guest can't read quiz answers      | R03     | yes         |
| API-0704 | P1       | Guest can't create a course        | R04     | yes         |
| API-0705 | P1       | Guest can't update a course        | R05     | yes         |
| API-0706 | P1       | Guest can't delete a course        | R06     | yes         |
| API-0707 | P1       | Guest can't add a participant      | R07     | yes         |
| API-0708 | P1       | Guest can't revoke access          | R08     | yes         |
| API-0709 | P1       | Guest can't review homework        | R09     | yes         |
| API-0710 | P1       | Guest can't upload a file          | R10     | yes         |
| API-0711 | P1       | Guest can't delete a file          | R11     | yes         |
| API-0712 | P1       | Guest can't create a chapter       | R12     | yes         |
| API-0713 | P1       | Guest can't update a chapter       | R13     | yes         |
| API-0714 | P1       | Guest can't delete a chapter       | R14     | yes         |
| API-0715 | P1       | Guest can't reorder chapters       | R15     | yes         |
| API-0716 | P1       | Guest can't create an exercise     | R16     | yes         |
| API-0717 | P1       | Guest can't update an exercise     | R17     | yes         |
| API-0718 | P1       | Guest can't delete an exercise     | R18     | yes         |
| API-0719 | P1       | Guest can't reorder exercises      | R19     | yes         |
| API-0720 | P1       | Guest can't delete a user          | R20     | yes         |
| API-0721 | P1       | Guest can't enrol                  | R21     | yes         |
| API-0722 | P1       | Guest can't read a lesson          | R22     | yes         |
| API-0723 | P1       | Guest can't download a file        | R23     | yes         |
| API-0724 | P1       | Guest can't mark a chapter as read | R24     | yes         |
| API-0725 | P1       | Guest can't answer a quiz          | R25     | yes         |
| API-0726 | P1       | Guest can't send homework          | R26     | yes         |

#### 1.2. A student gets 403 from every admin endpoint and nothing changes (data-driven)

**Setup:** the target course.

**Steps:**

1. Read the course state
2. Send the request from the table as the outsider
    - expect: status 403 and the body is exactly `{"error":"Потрібні права адміністратора"}` [Administrator rights required]
3. Read the course state again
    - expect: it equals the state from step 1
4. Send the same request as the admin
    - expect: the success status from the requests table

| ID       | Priority | Scenario name                        | Request | Implemented |
| -------- | -------- | ------------------------------------ | ------- | ----------- |
| API-0727 | P1       | Student can't list all courses       | R01     | yes         |
| API-0728 | P1       | Student can't read a course as admin | R02     | yes         |
| API-0729 | P1       | Student can't read quiz answers      | R03     | yes         |
| API-0730 | P1       | Student can't create a course        | R04     | yes         |
| API-0731 | P1       | Student can't update a course        | R05     | yes         |
| API-0732 | P1       | Student can't delete a course        | R06     | yes         |
| API-0733 | P1       | Student can't add a participant      | R07     | yes         |
| API-0734 | P1       | Student can't revoke access          | R08     | yes         |
| API-0735 | P1       | Student can't review homework        | R09     | yes         |
| API-0736 | P1       | Student can't upload a file          | R10     | yes         |
| API-0737 | P1       | Student can't delete a file          | R11     | yes         |
| API-0738 | P1       | Student can't create a chapter       | R12     | yes         |
| API-0739 | P1       | Student can't update a chapter       | R13     | yes         |
| API-0740 | P1       | Student can't delete a chapter       | R14     | yes         |
| API-0741 | P1       | Student can't reorder chapters       | R15     | yes         |
| API-0742 | P1       | Student can't create an exercise     | R16     | yes         |
| API-0743 | P1       | Student can't update an exercise     | R17     | yes         |
| API-0744 | P1       | Student can't delete an exercise     | R18     | yes         |
| API-0745 | P1       | Student can't reorder exercises      | R19     | yes         |
| API-0746 | P1       | Student can't delete a user          | R20     | yes         |

#### 1.3. A foreign Origin is rejected and nothing changes (data-driven)

**Setup:** the target course.

**Steps:**

1. Read the course state
2. Send the request from the table as its allowed sender, with `Origin: https://evil.example` instead of the app's own
    - expect: status 403 and the body is exactly `{"error":"Неприпустиме джерело запиту"}` [Invalid request origin]
3. Read the course state again
    - expect: it equals the state from step 1
4. Send the same request as the same sender, with the app's own `Origin`
    - expect: the success status from the requests table

| ID       | Priority | Scenario name                               | Request | Implemented |
| -------- | -------- | ------------------------------------------- | ------- | ----------- |
| API-0747 | P1       | Foreign origin can't create a course        | R04     | yes         |
| API-0748 | P1       | Foreign origin can't update a course        | R05     | yes         |
| API-0749 | P1       | Foreign origin can't delete a course        | R06     | yes         |
| API-0750 | P1       | Foreign origin can't add a participant      | R07     | yes         |
| API-0751 | P1       | Foreign origin can't revoke access          | R08     | yes         |
| API-0752 | P1       | Foreign origin can't review homework        | R09     | yes         |
| API-0753 | P1       | Foreign origin can't upload a file          | R10     | yes         |
| API-0754 | P1       | Foreign origin can't delete a file          | R11     | yes         |
| API-0755 | P1       | Foreign origin can't create a chapter       | R12     | yes         |
| API-0756 | P1       | Foreign origin can't update a chapter       | R13     | yes         |
| API-0757 | P1       | Foreign origin can't delete a chapter       | R14     | yes         |
| API-0758 | P1       | Foreign origin can't reorder chapters       | R15     | yes         |
| API-0759 | P1       | Foreign origin can't create an exercise     | R16     | yes         |
| API-0760 | P1       | Foreign origin can't update an exercise     | R17     | yes         |
| API-0761 | P1       | Foreign origin can't delete an exercise     | R18     | yes         |
| API-0762 | P1       | Foreign origin can't reorder exercises      | R19     | yes         |
| API-0763 | P1       | Foreign origin can't delete a user          | R20     | yes         |
| API-0764 | P1       | Foreign origin can't enrol                  | R21     | yes         |
| API-0765 | P1       | Foreign origin can't mark a chapter as read | R24     | yes         |
| API-0766 | P1       | Foreign origin can't answer a quiz          | R25     | yes         |
| API-0767 | P1       | Foreign origin can't send homework          | R26     | yes         |

#### 1.4. A request without Origin is rejected and nothing changes (data-driven)

**Setup:** the target course.

**Steps:**

1. Read the course state
2. Send the request from the table as its allowed sender, without an `Origin` header
    - expect: status 403 and the body is exactly `{"error":"Неприпустиме джерело запиту"}`
3. Read the course state again
    - expect: it equals the state from step 1
4. Send the same request as the same sender, with the app's own `Origin`
    - expect: the success status from the requests table

| ID       | Priority | Scenario name                                 | Request | Implemented |
| -------- | -------- | --------------------------------------------- | ------- | ----------- |
| API-0768 | P2       | Request without Origin can't create a course  | R04     | yes         |
| API-0769 | P2       | Request without Origin can't delete a course  | R06     | yes         |
| API-0770 | P2       | Request without Origin can't upload a file    | R10     | yes         |
| API-0771 | P2       | Request without Origin can't update a chapter | R13     | yes         |

#### 1.5. Sign-up, sign-in and sign-out need the app's Origin (data-driven)

**Setup:** unused student credentials (`unregisteredStudent`). This scenario needs no target course. Register the created user for cleanup.

**Steps:**

1. Send `POST /api/auth/sign-up` with `{name,email,password}` as a guest, with the Origin from the table
    - expect: status 403, error `Неприпустиме джерело запиту`, no `Set-Cookie` header
2. Send `POST /api/auth/sign-in` with the same e-mail and password as another guest, with the app's own `Origin`
    - expect: status 401, so no account was created
3. Send the sign-up again with the app's own `Origin`
    - expect: status 201
4. Send `POST /api/auth/sign-in` as another guest, with the Origin from the table
    - expect: status 403, error `Неприпустиме джерело запиту`, no `Set-Cookie` header
5. Send `POST /api/auth/sign-out` in the signed-up student's session, with the Origin from the table
    - expect: status 403, error `Неприпустиме джерело запиту`, no `Set-Cookie` header
6. In the same session, send `POST /api/courses/demo-playwright/enroll` with the app's own `Origin`
    - expect: status 200, so the session still works

| ID       | Priority | Scenario name                           | Origin header          | Implemented |
| -------- | -------- | --------------------------------------- | ---------------------- | ----------- |
| API-0772 | P2       | Foreign origin can't sign up, in or out | `https://evil.example` | yes         |
| API-0773 | P2       | Missing Origin can't sign up, in or out | no `Origin` header     | yes         |

### 2. Lessons and files are closed to an unenrolled student

**Start:** API · lesson, file and learning endpoints of a course
**File:** `tests/api/access-control/closed-content.spec.ts`
**Tags:** `@api`, `@access-control`
**Notes:** the sender is a new student (`studentApi`) who isn't enrolled. The guest and the foreign course are covered in other groups.

#### 2.1. A student who isn't enrolled gets 403 and nothing is saved (data-driven)

**Setup:** the admin creates through the API a published course with a unique title; a published chapter with the homework `Домашнє завдання`; in it a quiz (options `А`, `Б`, answer `0`) and a code exercise (starter `function solve(a) {}`, tests `[{"input":[1],"expected":1}]`), both with a title and a prompt; a file `material.txt` with the content `material`.

**Steps:**

1. Send the request from the table as the student
    - expect: status 403, error `Спочатку запишіться на курс` [Enrol in the course first]
2. Enrol the student (`POST /api/courses/<courseId>/enroll`) and read `GET /api/courses/<courseId>/chapters/<chapterId>`
    - expect: `read` is `false`, `submission` is `null`, each of the two exercises has `passed: 0` and `saved_answer: ""`
3. Send the same request again
    - expect: status 200

| ID       | Priority | Scenario name                                   | Request                                                                        | Body                                                       | Implemented |
| -------- | -------- | ----------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------- | ----------- |
| API-0774 | P1       | Unenrolled student can't read a lesson          | `GET /api/courses/<courseId>/chapters/<chapterId>`                             | none                                                       | yes         |
| API-0775 | P1       | Unenrolled student can't download a course file | `GET /api/courses/<courseId>/attachments/<fileId>`                             | none                                                       | yes         |
| API-0776 | P1       | Unenrolled student can't mark a chapter as read | `POST /api/courses/<courseId>/chapters/<chapterId>/progress`                   | `{"done":true}`                                            | yes         |
| API-0777 | P1       | Unenrolled student can't answer a quiz          | `POST /api/courses/<courseId>/chapters/<chapterId>/exercises/<quizId>/attempt` | `{"answer":0}`                                             | yes         |
| API-0778 | P1       | Unenrolled student can't send a code result     | `POST /api/courses/<courseId>/chapters/<chapterId>/exercises/<codeId>/attempt` | `{"code":"function solve(a) { return a; }","passed":true}` | yes         |
| API-0779 | P1       | Unenrolled student can't send homework          | `POST /api/courses/<courseId>/chapters/<chapterId>/homework`                   | `{"content":"Друга відповідь"}`                            | yes         |

### 3. Resources of another course

**Start:** API · a URL of course A with an ID from course B
**File:** `tests/api/access-control/other-course.spec.ts`
**Tags:** `@api`, `@access-control`
**Notes:** each test creates two courses of its own, A and B. B has: a published chapter `<chB>` with homework; a quiz `<quizB>` (two options, answer `0`) and a code exercise `<codeB>` (tests `[{"input":[1],"expected":1}]`), in this order; a file `<fileB>` with the content `material`. A has a published chapter `<chA>`.

#### 3.1. A student of course A can't reach course B through A's URL (data-driven)

**Setup:** courses A and B, created by the admin through the API; a new student (`studentApi`) enrolled in A only.

**Steps:**

1. Send the request from the table as the student
    - expect: status 404 and the error from the table
2. The admin adds the student to B (`POST /api/courses/<B>/students` with `{email}`), and the student reads `GET /api/courses/<B>/chapters/<chB>`
    - expect: `read` is `false`, `submission` is `null`, each exercise has `passed: 0` and `saved_answer: ""`
3. Send the request from the column "Through B" with the same body, as the student
    - expect: status 200

| ID       | Priority | Scenario name                                    | Request                                                          | Body                            | Through B                                                        | Error                | Implemented |
| -------- | -------- | ------------------------------------------------ | ---------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------- | -------------------- | ----------- |
| API-0780 | P1       | Another course's lesson isn't found              | `GET /api/courses/<A>/chapters/<chB>`                            | none                            | `GET /api/courses/<B>/chapters/<chB>`                            | `Розділ не знайдено` | yes         |
| API-0781 | P1       | Another course's file can't be downloaded        | `GET /api/courses/<A>/attachments/<fileB>`                       | none                            | `GET /api/courses/<B>/attachments/<fileB>`                       | `Файл не знайдено`   | yes         |
| API-0782 | P1       | Another course's chapter can't be marked as read | `POST /api/courses/<A>/chapters/<chB>/progress`                  | `{"done":true}`                 | `POST /api/courses/<B>/chapters/<chB>/progress`                  | `Розділ не знайдено` | yes         |
| API-0783 | P1       | Another course's chapter takes no attempt        | `POST /api/courses/<A>/chapters/<chB>/exercises/<quizB>/attempt` | `{"answer":0}`                  | `POST /api/courses/<B>/chapters/<chB>/exercises/<quizB>/attempt` | `Розділ не знайдено` | yes         |
| API-0784 | P1       | Another course's exercise takes no attempt       | `POST /api/courses/<A>/chapters/<chA>/exercises/<quizB>/attempt` | `{"answer":0}`                  | `POST /api/courses/<B>/chapters/<chB>/exercises/<quizB>/attempt` | `Вправу не знайдено` | yes         |
| API-0785 | P1       | Another course's chapter takes no homework       | `POST /api/courses/<A>/chapters/<chB>/homework`                  | `{"content":"Друга відповідь"}` | `POST /api/courses/<B>/chapters/<chB>/homework`                  | `Розділ не знайдено` | yes         |

#### 3.2. The admin can't change course B through course A's URL (data-driven)

**Setup:** courses A and B, created by the admin through the API; also a new student (`studentApi`) who is enrolled in B and sent the homework `Перша відповідь`; `<submissionB>` is `submission.id` in that student's lesson response. The admin returned it with `{"status":"REVISION","feedback":"Доповни відповідь"}`.

**Steps:**

1. Read the state of B: admin `GET /api/admin/courses/<B>` and `GET /api/admin/courses/<B>/chapters/<chB>`, the student's `GET /api/courses/<B>/chapters/<chB>`, and the admin's download of `<fileB>` (status and content)
2. Send the request from the table as the admin
    - expect: status 404 and the error from the table
3. Read the state of B again
    - expect: it equals the state from step 1
4. Send the request from the column "Through B" with the same body, as the admin
    - expect: status 200, or 201 for the new exercise

| ID       | Priority | Scenario name                                 | Request                                                    | Body                                                                                                          | Through B                                                  | Error                | Implemented |
| -------- | -------- | --------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------------- | ----------- |
| API-0786 | P1       | Admin read finds no chapter of another course | `GET /api/admin/courses/<A>/chapters/<chB>`                | none                                                                                                          | `GET /api/admin/courses/<B>/chapters/<chB>`                | `Розділ не знайдено` | yes         |
| API-0787 | P1       | Another course's chapter can't be updated     | `PATCH /api/courses/<A>/chapters/<chB>`                    | `{"title":"Змінений розділ","notes":"Changed","video_url":"","homework":"Домашнє завдання","published":true}` | `PATCH /api/courses/<B>/chapters/<chB>`                    | `Розділ не знайдено` | yes         |
| API-0788 | P1       | Another course's chapter can't be deleted     | `DELETE /api/courses/<A>/chapters/<chB>`                   | none                                                                                                          | `DELETE /api/courses/<B>/chapters/<chB>`                   | `Розділ не знайдено` | yes         |
| API-0789 | P1       | Another course's chapter gets no exercise     | `POST /api/courses/<A>/chapters/<chB>/exercises`           | `{"title":"Нова вправа","kind":"QUIZ","prompt":"?","options":["1","2"],"answer":0}`                           | `POST /api/courses/<B>/chapters/<chB>/exercises`           | `Розділ не знайдено` | yes         |
| API-0790 | P1       | Another course's exercise can't be updated    | `PATCH /api/courses/<A>/chapters/<chA>/exercises/<quizB>`  | `{"title":"Змінений квіз","kind":"QUIZ","prompt":"?","options":["1","2"],"answer":1}`                         | `PATCH /api/courses/<B>/chapters/<chB>/exercises/<quizB>`  | `Вправу не знайдено` | yes         |
| API-0791 | P1       | Another course's exercise can't be deleted    | `DELETE /api/courses/<A>/chapters/<chA>/exercises/<quizB>` | none                                                                                                          | `DELETE /api/courses/<B>/chapters/<chB>/exercises/<quizB>` | `Вправу не знайдено` | yes         |
| API-0792 | P1       | Another course's exercises can't be reordered | `POST /api/courses/<A>/chapters/<chB>/exercises/reorder`   | `{"ids":["<codeB>","<quizB>"]}`                                                                               | `POST /api/courses/<B>/chapters/<chB>/exercises/reorder`   | `Розділ не знайдено` | yes         |
| API-0793 | P1       | Another course's file can't be deleted        | `DELETE /api/courses/<A>/attachments/<fileB>`              | none                                                                                                          | `DELETE /api/courses/<B>/attachments/<fileB>`              | `Файл не знайдено`   | yes         |
| API-0794 | P1       | Another course's homework can't be reviewed   | `PATCH /api/courses/<A>/reviews/<submissionB>`             | `{"status":"ACCEPTED","feedback":""}`                                                                         | `PATCH /api/courses/<B>/reviews/<submissionB>`             | `Роботу не знайдено` | yes         |

#### 3.3. [API-0795] Reordering rejects a chapter or exercise of another course

**Priority:** P3
**Implemented:** yes
**Setup:** courses A and B; in A's chapter `<chA>` a quiz `<quizA>` as well. All created by the admin through the API.

**Steps:**

1. Read `GET /api/admin/courses/<A>` and `GET /api/admin/courses/<A>/chapters/<chA>` as the admin
2. Send `POST /api/courses/<A>/chapters/reorder` with `{"ids":["<chB>"]}`
    - expect: status 400, error `Порядок має містити всі елементи без повторів` [The order must contain every item without repeats]
3. Send `POST /api/courses/<A>/chapters/<chA>/exercises/reorder` with `{"ids":["<quizB>"]}`
    - expect: status 400, the same error
4. Read both A responses again
    - expect: they equal the ones from step 1
5. Send both requests again with A's own IDs: `{"ids":["<chA>"]}` for the chapters and `{"ids":["<quizA>"]}` for the exercises
    - expect: status 200 for both

### 4. Public course responses hide exercises and files

**Start:** API · `GET /api/courses/:courseId`, and `GET /courses/:courseId` (the page's HTML document)
**File:** `tests/api/access-control/public-content.spec.ts`
**Tags:** `@api`, `@access-control`
**Notes:** the private values are every text that contains `SECRET-`, and the IDs of both exercises and of the file. Notes, video URL, homework and draft chapters are covered by API-0601 to API-0604.

#### 4.1. The public course responses carry no exercise or file (data-driven)

**Setup:** the admin creates through the API a published course with a unique title and a published chapter `Перший розділ`; a quiz (title `SECRET-QUIZ-TITLE`, prompt `SECRET-QUIZ-PROMPT`, options `SECRET-OPTION-1`, `SECRET-OPTION-2`, answer `0`); a code exercise (title `SECRET-CODE-TITLE`, prompt `SECRET-CODE-PROMPT`, starter `// SECRET-STARTER`, tests `[{"input":["SECRET-INPUT"],"expected":"SECRET-EXPECTED"}]`); a file `SECRET-FILE.txt` with the content `SECRET-FILE-CONTENT`.

**Steps:**

1. Send `GET /api/courses/<courseId>` as the sender from the table
    - expect: status 200, the body contains `Перший розділ` and none of the private values
2. Request the page `GET /courses/<courseId>` as the same sender and read the whole response body, including the data in its scripts
    - expect: status 200, the body contains `Перший розділ` and none of the private values

| ID       | Priority | Scenario name                                 | Sender      | Implemented |
| -------- | -------- | --------------------------------------------- | ----------- | ----------- |
| API-0796 | P1       | Guest gets no exercises or files of a course  | guest       | yes         |
| API-0797 | P1       | Unenrolled student gets no exercises or files | new student | yes         |

### 5. The admin uses a lesson without enrolling

**Start:** API · lesson, file and learning endpoints of an own course
**File:** `tests/api/access-control/admin-lesson.spec.ts`
**Tags:** `@api`, `@access-control`
**Notes:** the sender is the seeded admin (`adminApi`), who never enrols. A draft chapter in a draft course is the most closed lesson there is.

#### 5.1. [API-0798] Admin reads and completes a draft lesson of a draft course

**Priority:** P2
**Implemented:** yes
**Setup:** the admin creates through the API a draft course with a unique title and a draft chapter with the homework `Домашнє завдання`; in it a quiz (options `А`, `Б`, answer `0`); a file `material.txt` with the content `material`.

**Steps:**

1. Send `GET /api/courses/<courseId>/chapters/<chapterId>`
    - expect: status 200, `read` is `false`, `submission` is `null`, the quiz has `passed: 0`
2. Download the file, `GET /api/courses/<courseId>/attachments/<fileId>`
    - expect: status 200 with `material`
3. Send `POST …/chapters/<chapterId>/progress` with `{"done":true}`
    - expect: status 200, `{"ok":true}`
4. Send `POST …/chapters/<chapterId>/exercises/<quizId>/attempt` with `{"answer":0}`
    - expect: status 200, `{"passed":true}`
5. Send `POST …/chapters/<chapterId>/homework` with `{"content":"Відповідь адміна"}`
    - expect: status 200, `{"ok":true}`
6. Read the lesson again
    - expect: `read` is `true`, the quiz has `passed: 1`, `submission.status` is `PENDING` and `submission.content` is `Відповідь адміна`

### 6. Guest is sent to sign in

**Start:** a protected route of an own course · guest
**File:** `tests/e2e/access-control/guest-redirects.spec.ts`
**Tags:** `@e2e`, `@access-control`
**Notes:** lessons and admin pages need page objects with only the URL and the level 1 heading.

#### 6.1. A guest who opens a lesson or an admin page lands on sign-in (data-driven)

**Setup:** the admin creates through the API a published course with a unique title, a published chapter (`<chapterId>`) and a draft chapter (`<draftChapterId>`); and a draft course with a published chapter (`<draftCourseId>`, `<draftCourseChapterId>`).

**Steps:**

1. Open the route from the table
    - expect: the URL is `/sign-in`
    - expect: the level 1 heading is `Увійти до навчання` [Sign in to learn]

| ID       | Priority | Scenario name                                         | Route                                            | Implemented |
| -------- | -------- | ----------------------------------------------------- | ------------------------------------------------ | ----------- |
| E2E-0701 | P1       | Guest is sent from a lesson to sign in                | `/learn/<courseId>/<chapterId>`                  | yes         |
| E2E-0702 | P1       | Guest is sent from course management to sign in       | `/admin/courses`                                 | yes         |
| E2E-0703 | P1       | Guest is sent from an admin course page to sign in    | `/admin/courses/<courseId>`                      | yes         |
| E2E-0704 | P1       | Guest is sent from an admin chapter page to sign in   | `/admin/courses/<courseId>/chapters/<chapterId>` | yes         |
| E2E-0705 | P2       | Guest is sent from /admin to sign in                  | `/admin`                                         | yes         |
| E2E-0706 | P2       | Guest is sent from a draft chapter to sign in         | `/learn/<courseId>/<draftChapterId>`             | yes         |
| E2E-0707 | P2       | Guest is sent from a draft course's lesson to sign in | `/learn/<draftCourseId>/<draftCourseChapterId>`  | yes         |

### 7. Student is turned away from closed pages

**Start:** a protected route of an own course · new student (`signedInStudent`)
**File:** `tests/e2e/access-control/student-redirects.spec.ts`
**Tags:** `@e2e`, `@access-control`
**Notes:** lessons and admin pages need page objects with only the URL and the level 1 heading.

#### 7.1. A student who opens an admin page lands on the dashboard (data-driven)

**Setup:** the admin creates through the API a published course with a unique title and a published chapter (`<chapterId>`).

**Steps:**

1. Open the route from the table
    - expect: the URL is `/dashboard`
    - expect: the level 1 heading is `Моє навчання` [My learning]

| ID       | Priority | Scenario name                                           | Route                                            | Implemented |
| -------- | -------- | ------------------------------------------------------- | ------------------------------------------------ | ----------- |
| E2E-0708 | P1       | Student is sent from course management to dashboard     | `/admin/courses`                                 | yes         |
| E2E-0709 | P1       | Student is sent from an admin course page to dashboard  | `/admin/courses/<courseId>`                      | yes         |
| E2E-0710 | P1       | Student is sent from an admin chapter page to dashboard | `/admin/courses/<courseId>/chapters/<chapterId>` | yes         |
| E2E-0711 | P2       | Student is sent from /admin to the dashboard            | `/admin`                                         | yes         |

#### 7.2. An unenrolled student who opens a lesson lands on the catalog (data-driven)

**Setup:** the admin creates through the API a published course with a unique title, a published chapter (`<chapterId>`) and a draft chapter (`<draftChapterId>`).

**Steps:**

1. Open the route from the table
    - expect: the URL is `/courses`
    - expect: the level 1 heading is `Курси` [Courses]

| ID       | Priority | Scenario name                                       | Route                                | Implemented |
| -------- | -------- | --------------------------------------------------- | ------------------------------------ | ----------- |
| E2E-0712 | P1       | Unenrolled student is sent from a lesson to catalog | `/learn/<courseId>/<chapterId>`      | yes         |
| E2E-0713 | P2       | Unenrolled student is sent from a draft chapter     | `/learn/<courseId>/<draftChapterId>` | yes         |

### 8. Admin opens any lesson

**Start:** `/learn/:courseId/:chapterId` of an own course · seeded admin (`signedInAs`)
**File:** `tests/e2e/access-control/admin-lessons.spec.ts`
**Tags:** `@e2e`, `@access-control`
**Notes:** the lesson page object needs only the URL and the level 1 heading. The test only reads.

#### 8.1. The admin opens a lesson without enrolling (data-driven)

**Setup:** the admin creates through the API a course with a unique title and one chapter `Перший розділ`, published or draft as the table says.

**Steps:**

1. Open the lesson
    - expect: the URL stays `/learn/<courseId>/<chapterId>`
    - expect: the level 1 heading is `Перший розділ`

| ID       | Priority | Scenario name                                    | Course    | Chapter   | Implemented |
| -------- | -------- | ------------------------------------------------ | --------- | --------- | ----------- |
| E2E-0714 | P2       | Admin opens a published lesson without enrolling | published | published | yes         |
| E2E-0715 | P2       | Admin opens a draft chapter                      | published | draft     | yes         |
| E2E-0716 | P2       | Admin opens a lesson of a draft course           | draft     | published | yes         |

## Findings

### Possible app bugs

- None.

### Corrections for `dojo-lms-business-context`

- None.

### Open questions

- None. Answered by `lms.md` §Доступ до сторінок (app commit `240ccf3`): the student's redirect from admin pages (7.1), the unenrolled student's redirect from lessons (7.2), and the admin's own progress, attempts and homework (5.1).
