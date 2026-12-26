# Exercises Test Plan

## Application Overview

A student solves two kinds of exercise on the lesson page, tab `Вправи` [Exercises]: a quiz, which the server grades, and a JavaScript exercise, which runs in the student's browser inside a sandbox. Passing every exercise is needed to complete a chapter, so a lost or false result, a leaked quiz answer or student code that escapes the sandbox breaks the learning record or the student's account. Tests of other areas already cover: who may call the attempt endpoint (API-0725, a guest; API-0766, a foreign `Origin`; API-0777 and API-0778, an unenrolled student; API-0783 and API-0784, another course's IDs); that the admin's chapter response with the quiz answers is closed (API-0703, API-0729); and that the public course page and API reveal no exercise (API-0796, API-0797). None of them reads an enrolled student's lesson response or lesson page, so API-0801 and API-0802 do. Left to later runs: creating, editing, reordering and deleting exercises, completion and progress, lesson navigation and Markdown, network failures and double submits.

## Test Scenarios

### 1. The quiz answer stays on the server

**Start:** API · lesson endpoint, attempt endpoint and the lesson page of an own course
**File:** `tests/api/exercises/quiz-grading.spec.ts`
**Tags:** `@api`, `@exercises`
**Notes:** each test has its own course (published, one published chapter) with a quiz titled `Квіз оцінювання`, options `Варіант А`, `Варіант Б`, `Варіант В`, `answer: 1`, and its own new student (`studentApi`), enrolled. All setup goes through the API.

#### 1.1. [API-0801] Student's lesson and attempt responses don't reveal the quiz answer

**Priority:** P1
**Implemented:** yes
**Setup:** the course and the student from the notes.

**Steps:**

1. As the admin, read `GET /api/admin/courses/<courseId>/chapters/<chapterId>`
    - expect: status 200, the quiz has `answer: 1`, so there is an answer to hide
2. As the student, read `GET /api/courses/<courseId>/chapters/<chapterId>`
    - expect: status 200, the quiz has the title `Квіз оцінювання` and no property `answer`
3. Send `POST …/exercises/<quizId>/attempt` with `{"answer":0}`
    - expect: status 200 and the body is exactly `{"passed":false}`
4. Read the lesson again
    - expect: the quiz has `passed: 0`, `saved_answer: "0"` and no property `answer`
5. Send the attempt with `{"answer":1}`
    - expect: status 200 and the body is exactly `{"passed":true}`

#### 1.2. [API-0802] Lesson page sends no quiz answer to the student

**Priority:** P1
**Implemented:** yes
**Setup:** the course and the student from the notes. The student has sent `{"answer":0}`. A method that requests `GET /learn/<courseId>/<chapterId>` with optional headers has to be added to a controller.

**Steps:**

1. As the admin, read `GET /api/admin/courses/<courseId>/chapters/<chapterId>` as text
    - expect: it matches `/\\*"answer\\*"\s*:/`, so the pattern of the next steps finds an answer where there is one
2. As the student, request `GET /learn/<courseId>/<chapterId>` and read the whole HTML, including the data in its scripts
    - expect: status 200, the body contains `Квіз оцінювання` and `saved_answer`, so the exercise data is in it
    - expect: it doesn't match `/\\*"answer\\*"\s*:/`
3. Request the same URL with the header `RSC: 1`
    - expect: status 200, `Content-Type` contains `text/x-component`
    - expect: the body contains `Квіз оцінювання` and `saved_answer`
    - expect: it doesn't match `/\\*"answer\\*"\s*:/`

### 2. Rejected attempts

**Start:** API · `POST /api/courses/:courseId/chapters/:chapterId/exercises/:exerciseId/attempt`
**File:** `tests/api/exercises/attempt-errors.spec.ts`
**Tags:** `@api`, `@exercises`
**Notes:** each test has its own course (published, one published chapter) and its own new student (`studentApi`), enrolled. All setup goes through the API.

#### 2.1. A missing or out-of-range quiz answer is rejected (data-driven)

**Setup:** a quiz with options `Варіант А`, `Варіант Б`, `Варіант В`, `answer: 1`.

**Steps:**

1. Send the body from the table as the student
    - expect: status 400, error `Оберіть відповідь` [Choose an answer]
2. Read the lesson
    - expect: the quiz has `passed: 0` and `saved_answer: ""`
3. Send `{"answer":1}`
    - expect: status 200, `{"passed":true}`
4. Read the lesson again
    - expect: the quiz has `passed: 1` and `saved_answer: "1"`, so step 2 would have seen a saved attempt

| ID       | Priority | Scenario name                            | Body             | Implemented |
| -------- | -------- | ---------------------------------------- | ---------------- | ----------- |
| API-0803 | P3       | Attempt without an answer is rejected    | `{}`             | yes         |
| API-0804 | P3       | Negative answer is rejected              | `{"answer":-1}`  | yes         |
| API-0805 | P3       | Answer after the last option is rejected | `{"answer":3}`   | yes         |
| API-0806 | P3       | Answer sent as text is rejected          | `{"answer":"1"}` | yes         |

#### 2.2. A malformed code result is rejected (data-driven)

**Setup:** a code exercise with starter `function solve(a) {}` and tests `[{"input":[1],"expected":1}]`.

**Steps:**

1. Send the body from the table as the student
    - expect: status 400, error `Некоректний результат виконання` [Invalid run result]
2. Read the lesson
    - expect: the exercise has `passed: 0` and `saved_answer: ""`
3. Send `{"code":<20 000 characters "x">,"passed":true}`
    - expect: status 200, `{"passed":true}`, so code of exactly 20 000 characters is accepted
4. Read the lesson again
    - expect: the exercise has `passed: 1` and `saved_answer` is those 20 000 characters

| ID       | Priority | Scenario name                           | Body                                             | Implemented |
| -------- | -------- | --------------------------------------- | ------------------------------------------------ | ----------- |
| API-0807 | P3       | Code result without passed is rejected  | `{"code":"function solve(a) { return a; }"}`     | yes         |
| API-0808 | P3       | Code that isn't text is rejected        | `{"code":1,"passed":true}`                       | yes         |
| API-0809 | P3       | Code over 20 000 characters is rejected | `{"code":<20 001 characters "x">,"passed":true}` | yes         |

### 3. Solving a quiz

**Start:** `/learn/:courseId/:chapterId` of an own course · new student (`signedInStudent`), enrolled
**File:** `tests/e2e/exercises/quiz.spec.ts`
**Tags:** `@e2e`, `@exercises`
**Notes:** tab `Вправи` in the tablist `Матеріали розділу` [Chapter materials]; it isn't kept after a reload. An exercise card is the `article` inside the tab panel `Вправи` with the exercise title as its level 3 heading (the lesson itself is an outer `article`).
Every test creates through the API a published course, a published chapter and the quiz `Квіз` (prompt `Оберіть Б`, options `Варіант А`, `Варіант Б`, `Варіант В`, `answer: 1`), and enrols the student.

#### 3.1. [E2E-0801] Student answers a quiz wrong, tries again and passes

**Priority:** P1
**Implemented:** yes
**Setup:** as in the notes.

**Steps:**

1. Open the lesson and the tab `Вправи`
    - expect: the card `Квіз` has the group `Оберіть відповідь` [Choose an answer] with three radio buttons, none checked
    - expect: the button `Перевірити відповідь` [Check the answer] is disabled
    - expect: the card has no `✓ Виконано` [Done]
2. Choose `Варіант А` and click `Перевірити відповідь`
    - expect: the card's status is `Відповідь неправильна. Спробуйте ще раз.` [The answer is wrong. Try again.]
    - expect: the card has no `✓ Виконано`
3. Choose `Варіант В` and click `Перевірити відповідь`
    - expect: the status is `Відповідь неправильна. Спробуйте ще раз.`
4. Choose `Варіант Б` and click `Перевірити відповідь`
    - expect: the status is `✓ Правильно!` [Correct!]
    - expect: the card shows `✓ Виконано`

#### 3.2. [E2E-0802] Passed quiz stays passed after a wrong answer and a reload

**Priority:** P1
**Implemented:** yes
**Setup:** as in the notes.

**Steps:**

1. Open the lesson and the tab `Вправи`, choose `Варіант Б` and click `Перевірити відповідь`
    - expect: the status is `✓ Правильно!` and the card shows `✓ Виконано`
2. Choose `Варіант А` and click `Перевірити відповідь`
    - expect: the status is `Відповідь неправильна. Спробуйте ще раз.`
    - expect: the card still shows `✓ Виконано`
3. Reload and open the tab `Вправи`
    - expect: the card shows `✓ Виконано`
    - expect: the radio `Варіант А` is checked
    - expect: the card has no status message

### 4. Code results

**Start:** `/learn/:courseId/:chapterId` of an own course · new student (`signedInStudent`), enrolled
**File:** `tests/e2e/exercises/code-results.spec.ts`
**Tags:** `@e2e`, `@exercises`
**Notes:** tab `Вправи`; the card is the inner `article` with the exercise title as level 3 heading, with the textbox `JavaScript` and the button `Запустити тести` [Run tests]. The status has one line per test.
Every test creates through the API a published course, a published chapter and one code exercise, and enrols the student. `Сума`: prompt `Поверніть суму a і b`, starter `function solve(a, b) {}`, tests `[{"input":[2,3],"expected":5},{"input":[0,0],"expected":0},{"input":[-1,1],"expected":0}]`. `Порівняння`: prompt `Поверніть об’єкт`, starter `function solve() {}`, tests `[{"input":[],"expected":{"a":1,"b":[1,2]}}]`.

#### 4.1. [E2E-0803] Correct solution passes all tests and is kept after a reload

**Priority:** P1
**Implemented:** yes
**Setup:** the exercise `Сума`.

**Steps:**

1. Open the lesson and the tab `Вправи`
    - expect: the textbox `JavaScript` contains `function solve(a, b) {}`
    - expect: the card has no `✓ Виконано`
2. Replace the code with `function solve(a, b) { return a + b; }` and click `Запустити тести`
    - expect: the status shows `✓ Тест 1`, `✓ Тест 2` and `✓ Тест 3` [Test 1, 2, 3]
    - expect: the card shows `✓ Виконано`
3. Reload and open the tab `Вправи`
    - expect: the textbox contains `function solve(a, b) { return a + b; }`
    - expect: the card shows `✓ Виконано`

#### 4.2. [E2E-0804] Wrong solution shows the failed tests and isn't a pass

**Priority:** P1
**Implemented:** yes
**Setup:** the exercise `Сума`.

**Steps:**

1. Open the lesson and the tab `Вправи`, replace the code with `function solve(a, b) { return a - b; }` and click `Запустити тести`
    - expect: the status lines are `✗ Тест 1: очікується 5, отримано -1` [expected 5, got -1], `✓ Тест 2` and `✗ Тест 3: очікується 0, отримано -2`
    - expect: the card has no `✓ Виконано`
2. Reload and open the tab `Вправи`
    - expect: the textbox contains `function solve(a, b) { return a - b; }`
    - expect: the card has no `✓ Виконано`
3. Replace the code with `function solve(a, b) { return a + b; }` and click `Запустити тести`
    - expect: the card shows `✓ Виконано`, so a pass would have been visible before

#### 4.3. [E2E-0805] Correct solution that ends with a line comment passes

**Priority:** P2
**Implemented:** yes
**Possible bug:** B3, code whose last line has a `//` comment is reported as having no `solve`
**Setup:** the exercise `Сума`.

**Steps:**

1. Open the lesson and the tab `Вправи`, replace the code with the two lines `function solve(a, b) { return a + b; }` and `// готово`, and click `Запустити тести`
    - expect: the status shows `✓ Тест 1`, `✓ Тест 2` and `✓ Тест 3`
    - expect: the card shows `✓ Виконано`

#### 4.4. [E2E-0806] Object key order doesn't matter

**Priority:** P2
**Implemented:** yes
**Setup:** the exercise `Порівняння`.

**Steps:**

1. Open the lesson and the tab `Вправи`, replace the code with `function solve() { return { b: [1, 2], a: 1 }; }` and click `Запустити тести`
    - expect: the status is `✓ Тест 1`
    - expect: the card shows `✓ Виконано`

#### 4.5. Array order and value types matter (data-driven)

**Setup:** the exercise `Порівняння`.

**Steps:**

1. Open the lesson and the tab `Вправи`, replace the code with the one from the table and click `Запустити тести`
    - expect: the status is the line from the table
    - expect: the card has no `✓ Виконано`

| ID       | Priority | Scenario name                 | Code                                                 | Status line                                                            | Implemented |
| -------- | -------- | ----------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------- | ----------- |
| E2E-0807 | P2       | Different array order fails   | `function solve() { return { a: 1, b: [2, 1] }; }`   | `✗ Тест 1: очікується {"a":1,"b":[1,2]}, отримано {"a":1,"b":[2,1]}`   | yes         |
| E2E-0808 | P2       | Number returned as text fails | `function solve() { return { a: "1", b: [1, 2] }; }` | `✗ Тест 1: очікується {"a":1,"b":[1,2]}, отримано {"a":"1","b":[1,2]}` | yes         |

#### 4.6. [E2E-0814] Async solution passes

**Priority:** P2
**Implemented:** yes
**Setup:** the exercise `Сума`.

**Steps:**

1. Open the lesson and the tab `Вправи`, replace the code with `async function solve(a, b) { return await Promise.resolve(a + b); }` and click `Запустити тести`
    - expect: the status shows `✓ Тест 1`, `✓ Тест 2` and `✓ Тест 3`
    - expect: the card shows `✓ Виконано`

### 5. Code that can't be run

**Start:** `/learn/:courseId/:chapterId` of an own course · new student (`signedInStudent`), enrolled
**File:** `tests/e2e/exercises/code-errors.spec.ts`
**Tags:** `@e2e`, `@exercises`
**Notes:** tab `Вправи`, card locators as in group 4. Every test creates through the API a published course, a published chapter and the code exercise `Сума` (prompt `Поверніть суму a і b`, starter `function solve(a, b) {}`, tests `[{"input":[2,3],"expected":5}]`), and enrols the student. The errors are the card's `alert`.
A run that times out takes over 5 s: give the expects that wait for it `{ timeout: 10_000 }`.

#### 5.1. [E2E-0809] Infinite loop is stopped and the page keeps working

**Priority:** P1
**Implemented:** yes
**Setup:** as in the notes, plus a quiz `Квіз` (prompt `Оберіть Б`, options `Варіант А`, `Варіант Б`, `answer: 1`) in the same chapter.

**Steps:**

1. Open the lesson and the tab `Вправи`, replace the code of `Сума` with `function solve(a, b) { return 0; }` and click `Запустити тести`
    - expect: the status is `✗ Тест 1: очікується 5, отримано 0`
2. Replace the code with `while (true) {}` and click `Запустити тести`
    - expect: the card's button reads `Перевіряємо…` [Checking…] and is disabled
3. While it runs, choose `Варіант Б` in the card `Квіз` and click `Перевірити відповідь`
    - expect: the quiz status is `✓ Правильно!`
4. Wait for the run to end
    - expect: the alert of `Сума` is `Час виконання перевищено (5 секунд)` [Time limit exceeded (5 seconds)]
    - expect: the button `Запустити тести` is enabled and the textbox still contains `while (true) {}`
5. Reload and open the tab `Вправи`
    - expect: the textbox of `Сума` contains `function solve(a, b) { return 0; }`, so the loop wasn't saved
    - expect: the card `Сума` has no `✓ Виконано`
6. Replace the code with `function solve(a, b) { return a + b; }` and click `Запустити тести`
    - expect: the status is `✓ Тест 1` and the card shows `✓ Виконано`

#### 5.2. Broken code shows an error and isn't saved (data-driven)

**Setup:** as in the notes.

**Steps:**

1. Open the lesson and the tab `Вправи`, replace the code with `function solve(a, b) { return 0; }` and click `Запустити тести`
    - expect: the status is `✗ Тест 1: очікується 5, отримано 0`
2. Replace the code with the one from the table and click `Запустити тести`
    - expect: the card's alert contains the text from the table
    - expect: the card has no status message
    - expect: the textbox still contains the code from the table and the button `Запустити тести` is enabled
3. Reload and open the tab `Вправи`
    - expect: the textbox contains `function solve(a, b) { return 0; }`: the run of step 1 was saved, the broken code wasn't
    - expect: the card has no `✓ Виконано`

| ID       | Priority | Scenario name                   | Code                                            | Alert contains                                         | Implemented |
| -------- | -------- | ------------------------------- | ----------------------------------------------- | ------------------------------------------------------ | ----------- |
| E2E-0810 | P2       | Syntax error is shown           | `function solve( {`                             | `Unexpected token` (the browser's own text)            | yes         |
| E2E-0811 | P2       | Code without solve is reported  | `const x = 1;`                                  | `Оголосіть функцію solve` [Declare the function solve] | yes         |
| E2E-0812 | P2       | Thrown error's message is shown | `function solve() { throw new Error("boom"); }` | `boom`                                                 | yes         |

### 6. Code sandbox

**Start:** `/learn/:courseId/:chapterId` of an own course · new student (`signedInStudent`), enrolled
**File:** `tests/e2e/exercises/code-sandbox.spec.ts`
**Tags:** `@e2e`, `@exercises`
**Notes:** tab `Вправи`, card locators as in group 4. The student's code reports what it could reach: its result is printed in the failed test's status line as `"key":"value"` pairs.
Don't assert on the page's requests: Chromium reports the blocked `fetch` of `/api/health` as a request that fails with `csp`. No console error was seen.

#### 6.1. [E2E-0813] Student code can't reach the network, the page or the session

**Priority:** P1
**Implemented:** yes
**Setup:** the admin creates through the API a published course, a published chapter and a code exercise `Пісочниця` (prompt `Перевірте доступ`, tests `[{"input":[],"expected":null}]`); the student is enrolled. The code below is the student's answer; `<BASE_URL>` is `env.BASE_URL`, an absolute URL, because a relative one fails in the sandbox for another reason.

```js
async function solve() {
    const violations = [];
    addEventListener("securitypolicyviolation", (e) =>
        violations.push(e.effectiveDirective),
    );
    const url = "<BASE_URL>/api/health";
    const report = {};
    try {
        const r = await fetch(url, { mode: "no-cors" });
        report.fetch = "reached " + r.type;
    } catch (e) {
        report.fetch = "blocked " + e.name;
    }
    try {
        await fetch("<BASE_URL>/api/auth/sign-out", {
            method: "POST",
            mode: "no-cors",
            credentials: "include",
        });
        report.signOut = "reached";
    } catch (e) {
        report.signOut = "blocked " + e.name;
    }
    try {
        const x = new XMLHttpRequest();
        x.open("GET", url, false);
        x.send();
        report.xhr = "reached " + x.status;
    } catch (e) {
        report.xhr = "blocked " + e.name;
    }
    try {
        importScripts(url);
        report.importScripts = "reached";
    } catch (e) {
        report.importScripts = "blocked " + e.name;
    }
    try {
        await import(url);
        report.import = "reached";
    } catch (e) {
        report.import = "blocked " + e.name;
    }
    try {
        const s = new WebSocket("<BASE_URL>".replace("http", "ws"));
        report.webSocket = await new Promise((r) => {
            s.onopen = () => r("reached");
            s.onerror = () => r("blocked error");
        });
    } catch (e) {
        report.webSocket = "blocked " + e.name;
    }
    report.document = typeof document;
    report.window = typeof window;
    report.parent = typeof parent;
    report.localStorage = typeof localStorage;
    report.sessionStorage = typeof sessionStorage;
    report.cookieStore = typeof cookieStore;
    report.origin = self.origin;
    try {
        indexedDB.open("x");
        report.indexedDB = "open called";
    } catch (e) {
        report.indexedDB = "blocked " + e.name;
    }
    await new Promise((r) => setTimeout(r, 200));
    report.violations = violations;
    return report;
}
```

**Steps:**

1. Open the lesson and the tab `Вправи`, put the code into the textbox `JavaScript` and click `Запустити тести`
    - expect: the status contains `✗ Тест 1: очікується null, отримано {`, so the code ran to its end and made the report
2. Check the network probes in the status; each value is written only after the call was tried
    - expect: it contains `"fetch":"blocked TypeError"`, `"signOut":"blocked TypeError"`, `"xhr":"blocked NetworkError"`, `"importScripts":"blocked NetworkError"`, `"import":"blocked TypeError"` and `"webSocket":"blocked error"`
    - expect: the `violations` list contains `connect-src` and `script-src-elem`, so the content security policy did the blocking, not a missing server
3. Check the page and session probes
    - expect: it contains `"document":"undefined"`, `"window":"undefined"`, `"parent":"undefined"`, `"localStorage":"undefined"`, `"sessionStorage":"undefined"` and `"cookieStore":"undefined"`
    - expect: it contains `"origin":"null"` and `"indexedDB":"blocked SecurityError"`

## Findings

### Possible app bugs

- B3 in `known-issues.md` (E2E-0805). A correct solution whose last line has a `//` comment, either `function solve(a, b) { return a + b; } // готово` or the comment on a line of its own after the function, shows the alert `Оголосіть функцію solve`; nothing is run or saved. `exercises.md` §JavaScript-задача and `lms.md` §Результат перевірки вправ: `solve` is declared, so it is run. To reproduce: enrol, open a code exercise, enter the code, click `Запустити тести`. Cause in the source: `public/code-runner.html` appends `; return …` to the student's code on the same line, so the comment swallows it.

### Corrections for `dojo-lms-business-context`

- None.

### Open questions

- None. Answered by `lms.md` §Результат перевірки вправ and §Помилки валідації, and by `exercises.md` §JavaScript-задача (app commit `4be2848`): the result texts, code without `solve`, the messages for rejected attempts, the last attempt after a reload, and async `solve`.

Documented, but not tested, by the user's decision on 2026-12-26: `NaN` and `Infinity` count as `null`; the editor cuts code at 20 000 characters without a message; `throw "plain"` shows `Помилка виконання`.

Not checked in the app: from the source, `throw null` and `throw undefined` probably end in `Час виконання перевищено (5 секунд)`, because the runner's own error handling fails on them.
