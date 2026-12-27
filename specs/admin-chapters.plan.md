# Chapters and Exercises Management Test Plan

## Application Overview

The admin builds the content of a course: adds chapters, fills in their notes, video and homework, publishes them, adds quizzes and JavaScript exercises, puts both in order, changes them and deletes them. Students learn from this content, and their progress is counted from it: a mistake here shows wrong content, wipes or keeps the wrong results, or removes the wrong data.

Tests of other areas already cover parts of this. A new chapter with only a title and the tick `Опубліковано` [Published], on or off (E2E-1108, E2E-1109). Guests and students are turned away from the admin chapter page (E2E-0704, E2E-0710) and from every chapter and exercise endpoint, and these need the app's `Origin` (API-0712 to API-0719, API-0738 to API-0745, API-0755 to API-0762, API-0771). Another course's chapter or exercise can't be read, changed, deleted or reordered through a course's URL (API-0786 to API-0792, API-0795). The admin reads chapters and exercises with their answers (API-0516). Dismissing the confirm of `Видалити курс` [Delete course] keeps the course (E2E-0508). Draft chapters are hidden from students (E2E-1105, API-1109, API-1110). Homework of only whitespace is no homework, and clearing homework keeps the submissions (E2E-0903, API-0906, API-0922). Publishing a chapter or adding an exercise lowers the progress (E2E-1022, E2E-1023). How a lesson shows notes and videos, and how students solve exercises, belong to the areas `lesson` and `exercises`.

## Test Scenarios

### 1. Chapters on the admin course page

**Start:** `/admin/courses/<courseId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/admin-chapters/chapter-list.spec.ts`
**Tags:** `@e2e`, `@admin-chapters`
**Notes:** the chapters are under the heading `Розділи` [Chapters]: numbered links with the buttons `↑ <title>` and `↓ <title>`. Each test has its own published course and a new student (`registeredStudent`), enrolled through the API, who looks at the result in a second browser (`openBrowserAs`).

#### 1.1. [E2E-1301] Admin adds a chapter, fills it in and publishes it, and a student gets it

**Priority:** P1
**Implemented:** yes
**Setup:** a published course without chapters. The video host `https://video.example.test` is stubbed in the student's browser.

**Steps:**

1. Open the admin course page
    - expect: the block `Розділи` has no list items
2. Expand `Новий розділ` [New chapter], fill `Назва розділу` [Chapter title] with `Повний розділ`, leave `Опубліковано` unticked and click `Створити розділ` [Create chapter]
    - expect: the URL is `/admin/courses/<courseId>/chapters/<chapterId>` of the new chapter
    - expect: the level 1 heading is `Повний розділ`
    - expect: `Конспект (Markdown)` [Notes], `Посилання на відео` [Video link] and `Домашнє завдання (Markdown)` [Homework] are empty, `Опубліковано` is unticked, and the heading `Вправи (0)` [Exercises] is visible
3. Fill `Конспект (Markdown)` with `## Підзаголовок`, an empty line and `Рядок **жирний**.`, `Посилання на відео` with `https://video.example.test/a.mp4`, `Домашнє завдання (Markdown)` with `Напишіть **тест**.`, tick `Опубліковано` and click `Зберегти розділ` [Save chapter]
    - expect: the status `Збережено` [Saved] is visible
4. Reload the page
    - expect: the fields hold the three values, with the line breaks of the notes, and `Опубліковано` is ticked
5. As the student, open `/learn/<courseId>/<chapterId>`
    - expect: the tabs are `Конспект`, `Відео` [Video] and `ДЗ` [Homework]
    - expect: the panel `Конспект` has the level 2 heading `Підзаголовок` and `жирний` in bold
6. As the student, open the tab `Відео`
    - expect: the link `Відкрити відео →` [Open the video] has the href `https://video.example.test/a.mp4`
7. As the student, open the tab `ДЗ`
    - expect: the panel shows `Напишіть тест.` and the button `Надіслати роботу` [Send the work]

#### 1.2. [E2E-1302] Admin reorders chapters, and a student gets the new order

**Priority:** P2
**Implemented:** yes
**Setup:** a published course with the published chapters `Перший`, `Другий` and `Третій`.

**Steps:**

1. Open the admin course page
    - expect: the chapter links are `Перший`, `Другий`, `Третій`, in this order
    - expect: there is no button `↑ Перший` and no button `↓ Третій`
2. Click `↑ Третій`
    - expect: the chapter links are `Перший`, `Третій`, `Другий`
3. Click `↓ Перший`
    - expect: the chapter links are `Третій`, `Перший`, `Другий`
4. Reload the page
    - expect: the chapter links are `Третій`, `Перший`, `Другий`
    - expect: there is no button `↑ Третій` and no button `↓ Другий`
5. As the student, open `/courses/<courseId>`
    - expect: the list under `Програма курсу` [Course programme] is `01 / Третій`, `02 / Перший`, `03 / Другий`
6. As the student, click `Перейти до навчання` [Go to learning]
    - expect: the level 1 heading is `Третій`
    - expect: the block `Розділи` lists `1. Третій`, `2. Перший`, `3. Другий`, and `1. Третій` has `aria-current="page"`
7. As the student, click `Наступний розділ →` [Next chapter]
    - expect: the level 1 heading is `Перший`

#### 1.3. [E2E-1323] A title over 180 characters in the new-chapter form shows an error

**Priority:** P2
**Implemented:** yes
**Possible bug:** B7, the form cuts longer input without a message
**Setup:** a published course without chapters.
**Notes:** while the bug exists, the form creates a chapter with the cut title; it goes with the test's course. The 400 response is logged as a console error once the bug is fixed.

**Steps:**

1. Open the admin course page
    - expect: the block `Розділи` has no list items
2. Expand `Новий розділ`, fill `Назва розділу` with 181 characters and click `Створити розділ`
    - expect: the form shows the alert `Не більше 180 символів: title` [At most 180 characters: title]
    - expect: the URL is still `/admin/courses/<courseId>`
3. Reload the page
    - expect: the block `Розділи` has no list items

### 2. Changing a chapter

**Start:** `/admin/courses/<courseId>/chapters/<chapterId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/admin-chapters/chapter-settings.spec.ts`
**Tags:** `@e2e`, `@admin-chapters`
**Notes:** the form is under `Матеріали розділу` [Chapter content]. Each test has its own published course with one published chapter `Перший розділ` with the notes `Старий конспект`, the video link `https://video.example.test/a.mp4` and the homework `Старе завдання`, created through the API.

#### 2.1. [E2E-1303] Admin changes a chapter, clears its video and homework, and unpublishes it

**Priority:** P2
**Implemented:** yes
**Setup:** a new student (`registeredStudent`), enrolled through the API, who looks at the result in a second browser (`openBrowserAs`).

**Steps:**

1. Open the admin chapter page
    - expect: the fields hold the title, the notes, the video link and the homework, and `Опубліковано` is ticked
2. Fill `Назва розділу` with `Оновлений розділ` and `Конспект (Markdown)` with `Новий конспект`, empty `Посилання на відео` and `Домашнє завдання (Markdown)`, and click `Зберегти розділ`
    - expect: the status `Збережено` is visible
    - expect: the level 1 heading is `Оновлений розділ`
3. As the student, open `/learn/<courseId>/<chapterId>`
    - expect: the level 1 heading is `Оновлений розділ`
    - expect: the only tab is `Конспект`, and its panel shows `Новий конспект`
4. Untick `Опубліковано` and click `Зберегти розділ`
    - expect: the status `Збережено` is visible
5. As the student, reload the lesson
    - expect: the level 1 heading is `Сторінку не знайдено` [Page not found]

#### 2.2. [E2E-1304] A video link that the server rejects keeps the form filled and saves nothing

**Priority:** P2
**Implemented:** yes
**Notes:** `javascript:alert(1)` is a valid URL for the browser, so the form sends it. The 400 response is logged as a console error.

**Steps:**

1. Open the admin chapter page
    - expect: the form has no alert
2. Fill `Конспект (Markdown)` with `Нотатки після відмови` and `Посилання на відео` with `javascript:alert(1)`, and click `Зберегти розділ`
    - expect: the form shows the alert `Потрібне HTTP або HTTPS посилання` [An HTTP or HTTPS link is required]
    - expect: the two fields keep the typed values
    - expect: the button `Зберегти розділ` is enabled
3. Reload the page
    - expect: `Конспект (Markdown)` holds `Старий конспект` and `Посилання на відео` holds `https://video.example.test/a.mp4`

#### 2.3. Input over the limit in the chapter form shows an error and saves nothing (data-driven)

**Possible bug:** B7, the form cuts longer input without a message
**Notes:** the 400 response is logged as a console error once the bug is fixed.

**Steps:**

1. Open the admin chapter page
    - expect: the field from the table holds the old value
2. Fill the field with the new value and click `Зберегти розділ`
    - expect: the form shows the alert with the error from the table
3. Reload the page
    - expect: the field holds the old value

| ID       | Priority | Scenario name                                         | Field                         | Old value         | New value   | Error                                | Implemented |
| -------- | -------- | ----------------------------------------------------- | ----------------------------- | ----------------- | ----------- | ------------------------------------ | ----------- |
| E2E-1320 | P2       | Chapter title over 180 characters shows an error      | `Назва розділу`               | `Перший розділ`   | 181 × `a`   | `Не більше 180 символів: title`      | yes         |
| E2E-1321 | P2       | Chapter notes over 60000 characters show an error     | `Конспект (Markdown)`         | `Старий конспект` | 60001 × `a` | `Не більше 60000 символів: notes`    | yes         |
| E2E-1322 | P2       | Chapter homework over 10000 characters shows an error | `Домашнє завдання (Markdown)` | `Старе завдання`  | 10001 × `a` | `Не більше 10000 символів: homework` | yes         |

### 3. Adding exercises

**Start:** `/admin/courses/<courseId>/chapters/<chapterId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/admin-chapters/add-exercise.spec.ts`
**Tags:** `@e2e`, `@admin-chapters`
**Notes:** each test has its own published course with one published chapter without exercises. The form is in the collapsed `Нова вправа` [New exercise]. It has all fields for both types, stays open after adding and keeps its values, so scope its fields to this block. The fields: `Назва вправи` [Exercise title], `Тип` [Type], `Умова` [Task], `Варіанти тесту (JSON масив рядків)` [Quiz options], `Правильна відповідь тесту (нумерація від 0)` [Right answer], `Стартовий JavaScript — функція solve` [Starter code], `Тести JavaScript (JSON)` [Tests].

#### 3.1. [E2E-1305] Admin adds a quiz, and a student passes it

**Priority:** P1
**Implemented:** yes
**Setup:** a new student (`registeredStudent`), enrolled through the API, who solves in a second browser (`openBrowserAs`).

**Steps:**

1. Open the admin chapter page
    - expect: the heading `Вправи (0)` is visible
2. Expand `Нова вправа`
    - expect: `Тип` is `Тест` [Quiz]
3. Fill `Назва вправи` with `Довжина масиву`, `Умова` with `Яке значення має [4, 0, 8].length?`, the options with `["2", "3", "8"]` and the right answer with `1`, and click `Додати вправу` [Add exercise]
    - expect: the status `Збережено` is visible
    - expect: the heading is `Вправи (1)`
    - expect: there is a collapsed block `Довжина масиву · Тест`
    - expect: `Нова вправа` is still open, and its title, task, options and right answer keep the typed values
4. Reload the page and expand `Довжина масиву · Тест`
    - expect: its fields hold the title, the task, the options and the right answer `1`
5. As the student, open `/learn/<courseId>/<chapterId>` and the tab `Вправи`
    - expect: the exercise `Довжина масиву` shows the task and the options `2`, `3` and `8`, none of them checked
6. As the student, check `3` and click `Перевірити відповідь` [Check the answer]
    - expect: `✓ Правильно!` [Correct] and `✓ Виконано` [Done] are visible

#### 3.2. [E2E-1306] Admin adds a JavaScript exercise, and a student gets its starter code and passes its tests

**Priority:** P1
**Implemented:** yes
**Setup:** a new student (`registeredStudent`), enrolled through the API, who solves in a second browser (`openBrowserAs`).

**Steps:**

1. Open the admin chapter page
    - expect: the heading `Вправи (0)` is visible
2. Expand `Нова вправа`, fill `Назва вправи` with `Сума елементів`, select `JavaScript` in `Тип`, fill `Умова` with `Поверніть суму чисел у масиві numbers.`, the starter code with the three lines `function solve(numbers) {`, `  return 0;` and `}`, the tests with `[{"input": [[2, 3, 4]], "expected": 9}, {"input": [[]], "expected": 0}]`, and click `Додати вправу`
    - expect: the status `Збережено` is visible
    - expect: the heading is `Вправи (1)`
    - expect: there is a collapsed block `Сума елементів · JavaScript`
3. As the student, open `/learn/<courseId>/<chapterId>` and the tab `Вправи`
    - expect: the code editor holds the starter code
4. As the student, replace the code with a `solve` that returns the sum of `numbers` and click `Запустити тести` [Run the tests]
    - expect: `✓ Тест 1`, `✓ Тест 2` and `✓ Виконано` are visible

#### 3.3. Broken JSON is rejected in the browser (data-driven)

**Steps:**

1. Open the admin chapter page and expand `Нова вправа`
    - expect: the heading `Вправи (0)` is visible
2. Fill `Назва вправи` with `Тестова вправа`, `Умова` with `Умова вправи` and the field from the table with the value, and click `Додати вправу`
    - expect: the form shows the alert from the table
    - expect: no `POST` request to the exercises endpoint was sent
    - expect: the title, the task and the broken value stay in the form
    - expect: the heading is still `Вправи (0)`

| ID       | Priority | Scenario name                     | Field                                | Value      | Alert                       | Implemented |
| -------- | -------- | --------------------------------- | ------------------------------------ | ---------- | --------------------------- | ----------- |
| E2E-1307 | P2       | Broken options JSON sends nothing | `Варіанти тесту (JSON масив рядків)` | `["Один",` | `Некоректний JSON: options` | yes         |
| E2E-1308 | P2       | Broken tests JSON sends nothing   | `Тести JavaScript (JSON)`            | `[{`       | `Некоректний JSON: tests`   | yes         |

#### 3.4. [E2E-1309] A quiz that the server rejects keeps the form filled, and can be corrected

**Priority:** P2
**Implemented:** yes
**Notes:** the 400 response is logged as a console error.

**Steps:**

1. Open the admin chapter page and expand `Нова вправа`
    - expect: the heading `Вправи (0)` is visible
2. Fill `Назва вправи` with `Один варіант`, `Умова` with `Умова вправи`, the options with `["Один"]`, and click `Додати вправу`
    - expect: the form shows the alert `Додайте 2–8 варіантів і правильний номер відповіді` [Add 2 to 8 options and the right answer's number]
    - expect: the title, the task and the options stay in the form
    - expect: the heading is still `Вправи (0)`
3. Fill the options with `["Один", "Два"]` and click `Додати вправу`
    - expect: the status `Збережено` is visible and the form has no alert
    - expect: the heading is `Вправи (1)`

#### 3.5. Input over the limit in the exercise form shows an error and adds nothing (data-driven)

**Possible bug:** B7, the form cuts longer input without a message
**Notes:** the 400 response is logged as a console error once the bug is fixed.

**Steps:**

1. Open the admin chapter page and expand `Нова вправа`
    - expect: the heading `Вправи (0)` is visible
2. Fill `Назва вправи` with `Тестова вправа`, `Умова` with `Умова вправи`, then the field from the table with the value, and click `Додати вправу`
    - expect: the form shows the alert with the error from the table
    - expect: the heading is still `Вправи (0)`

| ID       | Priority | Scenario name                                      | Field                                  | Value       | Error                               | Implemented |
| -------- | -------- | -------------------------------------------------- | -------------------------------------- | ----------- | ----------------------------------- | ----------- |
| E2E-1324 | P2       | Exercise title over 180 characters shows an error  | `Назва вправи`                         | 181 × `a`   | `Не більше 180 символів: title`     | yes         |
| E2E-1325 | P2       | Exercise task over 10000 characters shows an error | `Умова`                                | 10001 × `a` | `Не більше 10000 символів: prompt`  | yes         |
| E2E-1326 | P2       | Starter code over 20000 characters shows an error  | `Стартовий JavaScript — функція solve` | 20001 × `a` | `Не більше 20000 символів: starter` | yes         |

#### 3.6. [E2E-1328] Clearing the example starter code saves it empty

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open the admin chapter page and expand `Нова вправа`
    - expect: the heading `Вправи (0)` is visible
    - expect: `Стартовий JavaScript — функція solve` holds the example with the three lines `function solve(a, b) {`, `  return a + b;` and `}`
2. Fill `Назва вправи` with `Без заготовки`, select `JavaScript` in `Тип`, fill `Умова` with `Умова вправи`, clear the starter code and click `Додати вправу`
    - expect: the status `Збережено` is visible
    - expect: the heading is `Вправи (1)`
3. Reload the page and expand `Без заготовки · JavaScript`
    - expect: `Стартовий JavaScript — функція solve` is empty

### 4. Changing exercises

**Start:** `/admin/courses/<courseId>/chapters/<chapterId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/admin-chapters/exercise-editor.spec.ts`
**Tags:** `@e2e`, `@admin-chapters`
**Notes:** each test has its own published course with one published chapter. Every exercise has a collapsed editor `<title> · Тест` or `<title> · JavaScript` with the button `Зберегти вправу` [Save exercise]; `Нова вправа` has fields with the same labels, so scope to the editor. A new student (`registeredStudent`) is enrolled through the API and looks at the result in a second browser (`openBrowserAs`).

#### 4.1. [E2E-1310] Saving a changed exercise resets the student's result and the course's completion

**Priority:** P1
**Implemented:** yes
**Setup:** the chapter has a quiz (`quizExercise`, answer `1`). The student has marked the chapter as read and answered the quiz correctly, through the API.

**Steps:**

1. Open the admin chapter page
    - expect: the block `Квіз · Тест` is visible
2. As the student, open `/dashboard`
    - expect: the course's card has the badge `Завершено` [Completed], `Завершено розділів: 1 / 1` [Chapters completed] and `100%`
3. Expand `Квіз · Тест`, fill `Умова` with `Оберіть варіант Б` and click `Зберегти вправу`
    - expect: the status `Збережено` is visible
4. As the student, reload the dashboard
    - expect: the card has the badge `У процесі` [In progress], `Завершено розділів: 0 / 1` and `0%`
5. As the student, open `/learn/<courseId>/<chapterId>`
    - expect: the text `✓ Конспект прочитано` [Notes read] is still visible
6. As the student, open the tab `Вправи`
    - expect: the exercise shows `Оберіть варіант Б`
    - expect: there is no `✓ Виконано`, and no option is checked

#### 4.2. The editor shows and keeps the stored starter code (data-driven)

**Setup:** the chapter has a JavaScript exercise `Задача` with one test, created through the API with the starter code from the table (checked: `not sent` leaves the field out of the request).

**Steps:**

1. Open the admin chapter page and expand `Задача · JavaScript`
    - expect: `Стартовий JavaScript — функція solve` holds the shown value
2. Click `Зберегти вправу` without changing anything
    - expect: the status `Збережено` is visible
3. Reload the page and expand `Задача · JavaScript`
    - expect: the field still holds the shown value
4. Expand `Нова вправа`
    - expect: its starter code is the example with the three lines `function solve(a, b) {`, `  return a + b;` and `}`
5. As the student, open `/learn/<courseId>/<chapterId>` and the tab `Вправи`
    - expect: the code editor holds the shown value

| ID       | Priority | Scenario name                                  | Starter code sent            | Shown value                  | Implemented |
| -------- | -------- | ---------------------------------------------- | ---------------------------- | ---------------------------- | ----------- |
| E2E-1311 | P2       | An exercise without starter code stays empty   | not sent                     | empty                        | yes         |
| E2E-1312 | P2       | The editor shows the author's own starter code | `function solve(numbers) {}` | `function solve(numbers) {}` | yes         |

#### 4.3. [E2E-1313] Admin reorders exercises, a student gets the new order and keeps the result

**Priority:** P2
**Implemented:** yes
**Setup:** the chapter has the quizzes `Квіз один`, `Квіз два` and `Квіз три`, each with the answer `1`. The student has answered `Квіз один` correctly, through the API.

**Steps:**

1. Open the admin chapter page
    - expect: the numbered list under `Вправи (3)` is `Квіз один`, `Квіз два`, `Квіз три`
    - expect: there is no button `↑ Квіз один` and no button `↓ Квіз три`
2. Click `↑ Квіз три`
    - expect: the list is `Квіз один`, `Квіз три`, `Квіз два`
3. Click `↓ Квіз один`
    - expect: the list is `Квіз три`, `Квіз один`, `Квіз два`
4. Reload the page
    - expect: the list and the collapsed editors are in the order `Квіз три`, `Квіз один`, `Квіз два`
5. As the student, open `/learn/<courseId>/<chapterId>` and the tab `Вправи`
    - expect: the exercise headings are `Квіз три`, `Квіз один`, `Квіз два`, in this order
    - expect: `Квіз один`, and no other exercise, shows `✓ Виконано`

#### 4.4. [E2E-1327] Saving an exercise with only its options reformatted keeps the student's result

**Priority:** P2
**Implemented:** yes
**Possible bug:** B8, every successful save resets the results
**Setup:** the chapter has a quiz (`quizExercise`, answer `1`). The student has answered it correctly, through the API.

**Steps:**

1. As the student, open `/learn/<courseId>/<chapterId>` and the tab `Вправи`
    - expect: the exercise `Квіз` shows `✓ Виконано`, and `Варіант Б` is checked
2. As the admin, open the admin chapter page, expand `Квіз · Тест`, fill `Варіанти тесту (JSON масив рядків)` with the same options, each on its own line, and click `Зберегти вправу`
    - expect: the status `Збережено` is visible
3. As the student, reload the lesson and open the tab `Вправи`
    - expect: the exercise `Квіз` still shows `✓ Виконано`, and `Варіант Б` is checked

### 5. Deleting chapters and exercises

**Start:** `/admin/courses/<courseId>/chapters/<chapterId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/admin-chapters/delete.spec.ts`
**Tags:** `@e2e`, `@admin-chapters`
**Notes:** each delete button asks through a native confirm. A new student (`registeredStudent`) is enrolled through the API and looks at the result in a second browser (`openBrowserAs`).

#### 5.1. [E2E-1314] Admin deletes a chapter after the confirm, and the progress counts without it

**Priority:** P1
**Implemented:** yes
**Setup:** a published course with the published chapters `Перший` and `Другий`; `Другий` has a quiz. The student has marked `Перший` as read, through the API. The test starts on the page of `Другий`.

**Steps:**

1. Open the admin page of `Другий`
    - expect: the level 1 heading is `Другий`
2. As the student, open `/dashboard`
    - expect: the course's card has `Завершено розділів: 1 / 2` and `50%`
3. Click `Видалити розділ` [Delete chapter] and accept the confirm
    - expect: the confirm's message is `Видалити розділ і його результати?` [Delete the chapter and its results?]
    - expect: the URL is `/admin/courses/<courseId>`
    - expect: the block `Розділи` has the link `Перший` and no link `Другий`
4. As the student, reload the dashboard
    - expect: the card has the badge `Завершено`, `Завершено розділів: 1 / 1` and `100%`
5. Open the deleted chapter's admin page again
    - expect: the level 1 heading is `Сторінку не знайдено`

#### 5.2. [E2E-1315] Admin deletes an exercise after the confirm, and the other one keeps its result

**Priority:** P2
**Implemented:** yes
**Setup:** a published course with one published chapter with the quizzes `Квіз один` and `Квіз два`, each with the answer `1`. The student has marked the chapter as read and answered `Квіз один` correctly, through the API.

**Steps:**

1. Open the admin chapter page
    - expect: the heading `Вправи (2)` and the block `Квіз два · Тест` are visible
2. As the student, open `/dashboard`
    - expect: the course's card has `Завершено розділів: 0 / 1` and `0%`
3. Expand `Квіз два · Тест`, click `Видалити вправу` [Delete exercise] and accept the confirm
    - expect: the confirm's message is `Видалити вправу та її результати?` [Delete the exercise and its results?]
    - expect: the heading is `Вправи (1)`
    - expect: there is no block `Квіз два · Тест`, and `Квіз один · Тест` is visible
4. As the student, reload the dashboard
    - expect: the card has the badge `Завершено`, `Завершено розділів: 1 / 1` and `100%`
5. As the student, open `/learn/<courseId>/<chapterId>` and the tab `Вправи`
    - expect: the only exercise is `Квіз один`, with `✓ Виконано`

### 6. Cancelling a delete

**Start:** the admin page from the table · seeded admin (`signedInAs`)
**File:** `tests/e2e/admin-chapters/cancel-delete.spec.ts`
**Tags:** `@e2e`, `@admin-chapters`
**Notes:** `course page` is `/admin/courses/<courseId>`, `chapter page` is `/admin/courses/<courseId>/chapters/<chapterId>`. Each test has its own published course with one published chapter `Перший розділ` with a quiz `Квіз`, a file `material.txt`, and one enrolled new student (`registeredStudent`), `<email>` is theirs; all created through the API. Deleting the course itself is E2E-0508.

#### 6.1. Dismissing the confirm sends nothing and changes nothing (data-driven)

**Steps:**

1. Open the admin page from the table
    - expect: what the table names is visible
2. Click the button from the table and dismiss the confirm (for `Видалити вправу`, first expand `Квіз · Тест`)
    - expect: the confirm's message is the one from the table
    - expect: no `DELETE` request was sent
    - expect: the URL hasn't changed
3. Reload the page
    - expect: what the table names is still visible

| ID       | Priority | Scenario name                                | Page         | Button              | Confirm message                      | What is visible                          | Implemented |
| -------- | -------- | -------------------------------------------- | ------------ | ------------------- | ------------------------------------ | ---------------------------------------- | ----------- |
| E2E-1316 | P1       | Cancelling keeps the chapter                 | chapter page | `Видалити розділ`   | `Видалити розділ і його результати?` | the level 1 heading `Перший розділ`      | yes         |
| E2E-1317 | P1       | Cancelling keeps the exercise                | chapter page | `Видалити вправу`   | `Видалити вправу та її результати?`  | the heading `Вправи (1)`                 | yes         |
| E2E-1318 | P1       | Cancelling keeps the course file             | course page  | `Видалити файл`     | `Видалити material.txt?`             | the link `material.txt`                  | yes         |
| E2E-1319 | P1       | Cancelling keeps the participant's enrolment | course page  | `Відкликати доступ` | `Відкликати доступ для <email>?`     | the heading `Учасники (1)` and `<email>` | yes         |

### 7. Editing an exercise through the API

**Start:** API · `PATCH /api/courses/:courseId/chapters/:chapterId/exercises/:exerciseId`
**File:** `tests/api/admin-chapters/exercise-update.spec.ts`
**Tags:** `@api`, `@admin-chapters`
**Notes:** `<lesson>` is `GET /api/courses/<courseId>/chapters/<chapterId>`, read with the user's own session.

#### 7.1. [API-1301] Changing an exercise resets every user's result for it, and only for it

**Priority:** P1
**Implemented:** yes
**Setup:** a published course with one published chapter with a quiz (`quizExercise`, answer `1`) and a code exercise (`sumExercise`), created by the admin through the API. Two new students are enrolled: the test's `registeredStudent` and a second one, signed up with `guestApi`. The first one has marked the chapter as read, answered the quiz with `1` and sent a passed result of the code exercise. The second one and the admin have answered the quiz with `1`.

**Steps:**

1. Read `<lesson>` as both students and the admin
    - expect: status 200, the quiz has `passed: 1` for all three, and the code exercise has `passed: 1` for the first student
2. As the admin, send `PATCH` of the quiz with `answer: 5`
    - expect: status 400, error `Додайте 2–8 варіантів і правильний номер відповіді`
    - expect: the quiz still has `passed: 1` for all three
3. As the admin, send `PATCH` of the quiz with all its fields and the prompt `Оберіть варіант Б`
    - expect: status 200, body `{"id":"<quizId>"}`
4. Read `<lesson>` as both students and the admin
    - expect: the quiz has `passed: 0` and `saved_answer: ""` for all three
    - expect: the first student still has `passed: 1` for the code exercise and `read: true`

#### 7.2. Saving an exercise without changes keeps its results (data-driven)

**Possible bug:** B8, every successful save resets the results
**Setup:** a published course with one published chapter with a quiz (`quizExercise`, answer `1`), created by the admin through the API. A new student (`registeredStudent`) is enrolled and has answered the quiz with `1`.

**Steps:**

1. Read `<lesson>` as the student
    - expect: status 200, the quiz has `passed: 1` and `saved_answer: "1"`
2. As the admin, send `PATCH` of the quiz with all its fields and the change from the table
    - expect: status 200, body `{"id":"<quizId>"}`
3. Read `<lesson>` as the student
    - expect: the quiz still has `passed: 1` and `saved_answer: "1"`

| ID       | Priority | Scenario name                                              | Change to the quiz                                  | Implemented |
| -------- | -------- | ---------------------------------------------------------- | --------------------------------------------------- | ----------- |
| API-1361 | P2       | The same values keep the results                           | none                                                | yes         |
| API-1362 | P2       | Outer spaces in the title and the options keep the results | `title` and every option with 2 spaces on each side | yes         |

#### 7.3. Any changed value resets the results (data-driven)

**Setup:** as in 7.2.

**Steps:**

1. Read `<lesson>` as the student
    - expect: status 200, the quiz has `passed: 1`
2. As the admin, send `PATCH` of the quiz with all its fields and the change from the table
    - expect: status 200, body `{"id":"<quizId>"}`
3. Read `<lesson>` as the student
    - expect: the quiz has `passed: 0` and `saved_answer: ""`

| ID       | Priority | Scenario name                              | Change to the quiz                  | Implemented |
| -------- | -------- | ------------------------------------------ | ----------------------------------- | ----------- |
| API-1363 | P2       | A new title resets the results             | `title`: `Новий квіз`               | yes         |
| API-1364 | P3       | Outer spaces in the task reset the results | `prompt` with 2 spaces on each side | yes         |

### 8. Deleting through the API

**Start:** API · `DELETE /api/courses/:courseId/chapters/:chapterId`, `DELETE …/chapters/:chapterId/exercises/:exerciseId`
**File:** `tests/api/admin-chapters/delete.spec.ts`
**Tags:** `@api`, `@admin-chapters`

#### 8.1. [API-1302] Deleting a chapter removes its exercises and students' work, and nothing of another chapter

**Priority:** P1
**Implemented:** yes
**Setup:** a published course with two published chapters A and B, created by the admin through the API, each with homework and a quiz (`quizExercise`, answer `1`). A new student is enrolled and, in each chapter, has marked it as read, answered the quiz with `1` and sent the homework `Відповідь студента`. `<submissionId>` is `submission.id` of A in the student's lesson response.

**Steps:**

1. As the student, read the lessons of A and B
    - expect: status 200, `read: true`, the quiz has `passed: 1`, `submission.status` is `PENDING`
2. As the admin, send `DELETE` of A
    - expect: status 200, body `{"ok":true}`
3. As the admin, read `GET /api/admin/courses/<courseId>` and `GET /api/admin/courses/<courseId>/chapters/<chapterA>`
    - expect: the course's `chapters` is only B
    - expect: the chapter answers 404, error `Розділ не знайдено` [Chapter not found]
4. As the student, read A's lesson and send A's quiz attempt with `{"answer":1}`
    - expect: status 404, error `Розділ не знайдено` for both
5. As the admin, send `PATCH /api/courses/<courseId>/reviews/<submissionId>` with `{"status":"ACCEPTED","feedback":""}`
    - expect: status 404, error `Роботу не знайдено` [Submission not found]
6. As the student, read B's lesson
    - expect: status 200, `read: true`, the quiz has `passed: 1`, `submission.status` is `PENDING`, `chapters` is only B
7. As the admin, send `DELETE` of A again
    - expect: status 404, error `Розділ не знайдено`

#### 8.2. [API-1365] Deleting an exercise removes only it and its results

**Priority:** P2
**Implemented:** yes
**Setup:** a published course with one published chapter with homework, a quiz A (`quizExercise`, answer `1`) and a quiz B (the same with the title `Другий квіз`), created by the admin through the API. A new student (`registeredStudent`) is enrolled and has marked the chapter as read, answered both quizzes with `1` and sent the homework `Відповідь студента`.

**Steps:**

1. As the student, read the lesson
    - expect: status 200, `read: true`, both quizzes have `passed: 1`, `submission.status` is `PENDING`
2. As the admin, send `DELETE` of A
    - expect: status 200, body `{"ok":true}`
3. As the student, read the lesson
    - expect: `exercises` is only B, with `passed: 1`
    - expect: `read: true`, `submission.status` is `PENDING`
4. As the student, send A's attempt with `{"answer":1}`
    - expect: status 404, error `Вправу не знайдено` [Exercise not found]
5. As the admin, send `DELETE` of A again
    - expect: status 404, error `Вправу не знайдено`

### 9. Reordering through the API

**Start:** API · `POST /api/courses/:courseId/chapters/reorder`, `POST …/chapters/:chapterId/exercises/reorder`
**File:** `tests/api/admin-chapters/reorder.spec.ts`
**Tags:** `@api`, `@admin-chapters`
**Notes:** the sender is the admin. Each test has its own course with three chapters `<c1>`, `<c2>`, `<c3>`; `<c1>` has three quizzes `<e1>`, `<e2>`, `<e3>`. `<unknown>` is a random UUID. `<order>` is the chapter and exercise IDs in the order of `GET /api/admin/courses/<courseId>` and of `GET /api/admin/courses/<courseId>/chapters/<c1>`.

#### 9.1. A list that isn't all items once is rejected and the order stays (data-driven)

**Steps:**

1. Read `<order>`
    - expect: the chapters are `<c1>`, `<c2>`, `<c3>` and the exercises `<e1>`, `<e2>`, `<e3>`
2. Send the row's body to the row's endpoint (`chapters` is the course's, `exercises` is `<c1>`'s)
    - expect: status 400 and the error from the table
3. Read `<order>`
    - expect: it is the same as in step 1

| ID       | Priority | Scenario name                           | Endpoint    | Body                                 | Error                                           | Implemented |
| -------- | -------- | --------------------------------------- | ----------- | ------------------------------------ | ----------------------------------------------- | ----------- |
| API-1303 | P2       | Chapter order without one chapter       | `chapters`  | `{"ids":[<c2>,<c1>]}`                | `Порядок має містити всі елементи без повторів` | yes         |
| API-1304 | P2       | Chapter order with a repeated chapter   | `chapters`  | `{"ids":[<c2>,<c2>,<c1>]}`           | `Порядок має містити всі елементи без повторів` | yes         |
| API-1305 | P2       | Chapter order with an unknown ID        | `chapters`  | `{"ids":[<c3>,<c2>,<unknown>]}`      | `Порядок має містити всі елементи без повторів` | yes         |
| API-1306 | P2       | Chapter order with one ID too many      | `chapters`  | `{"ids":[<c3>,<c2>,<c1>,<unknown>]}` | `Порядок має містити всі елементи без повторів` | yes         |
| API-1307 | P2       | Exercise order without one exercise     | `exercises` | `{"ids":[<e2>,<e1>]}`                | `Порядок має містити всі елементи без повторів` | yes         |
| API-1308 | P2       | Exercise order with a repeated exercise | `exercises` | `{"ids":[<e2>,<e2>,<e1>]}`           | `Порядок має містити всі елементи без повторів` | yes         |
| API-1309 | P2       | Exercise order with an unknown ID       | `exercises` | `{"ids":[<e3>,<e2>,<unknown>]}`      | `Порядок має містити всі елементи без повторів` | yes         |
| API-1310 | P3       | An order request needs the list of IDs  | `chapters`  | `{}`                                 | `Обов’язкове поле: ids` [Required field: ids]   | yes         |

### 10. Chapter field validation

**Start:** API · `POST /api/courses/:courseId/chapters`, `PATCH /api/courses/:courseId/chapters/:chapterId`
**File:** `tests/api/admin-chapters/chapter-validation.spec.ts`
**Tags:** `@api`, `@admin-chapters`
**Notes:** the sender is the admin. The base body is `{"title":"QA Chapter","notes":"Notes","video_url":"","homework":"Homework","published":true}`; each rejected row changes one thing in it.

#### 10.1. An invalid chapter is rejected and nothing is saved (data-driven)

**Setup:** an own course with one draft chapter, created through the API.

**Steps:**

1. Read `GET /api/admin/courses/<courseId>`
    - expect: status 200, one chapter
2. Send `POST …/chapters` with the row's body
    - expect: status 400 and the error from the table
3. Send `PATCH …/chapters/<chapterId>` with the same body
    - expect: status 400 and the error from the table
4. Read `GET /api/admin/courses/<courseId>`
    - expect: the response is the same as in step 1

| ID       | Priority | Scenario name                             | Change to the base body                         | Error                                              | Implemented |
| -------- | -------- | ----------------------------------------- | ----------------------------------------------- | -------------------------------------------------- | ----------- |
| API-1311 | P2       | A `javascript:` video link is rejected    | `video_url`: `javascript:alert(1)`              | `Потрібне HTTP або HTTPS посилання`                | yes         |
| API-1312 | P2       | An FTP video link is rejected             | `video_url`: `ftp://example.test/a.mp4`         | `Потрібне HTTP або HTTPS посилання`                | yes         |
| API-1313 | P2       | A video link with a user name is rejected | `video_url`: `https://user@example.test/a.mp4`  | `Потрібне HTTP або HTTPS посилання`                | yes         |
| API-1314 | P2       | A video link with a password is rejected  | `video_url`: `https://:pass@example.test/a.mp4` | `Потрібне HTTP або HTTPS посилання`                | yes         |
| API-1315 | P2       | A relative video link is rejected         | `video_url`: `/a.mp4`                           | `Потрібне HTTP або HTTPS посилання`                | yes         |
| API-1316 | P2       | A chapter needs a title                   | no `title`                                      | `Обов’язкове поле: title`                          | yes         |
| API-1317 | P2       | Spaces around a chapter title don't count | `title`: `a` with 3 spaces on each side         | `Назва — щонайменше 2 символи`                     | yes         |
| API-1318 | P2       | A chapter title over 180 characters       | `title`: 181 characters                         | `Не більше 180 символів: title`                    | yes         |
| API-1319 | P2       | Notes over 60000 characters               | `notes`: 60001 characters                       | `Не більше 60000 символів: notes`                  | yes         |
| API-1320 | P2       | A video link over 2000 characters         | `video_url`: an `https://` link of 2001         | `Не більше 2000 символів: video_url`               | yes         |
| API-1321 | P2       | Homework over 10000 characters            | `homework`: 10001 characters                    | `Не більше 10000 символів: homework`               | yes         |
| API-1322 | P2       | A chapter's `published` must be a boolean | `published`: `"true"`                           | `Потрібне значення true або false: published`      | yes         |
| API-1323 | P3       | Notes that aren't a string                | `notes`: `null`                                 | `Потрібен текст: notes`                            | yes         |
| API-1324 | P3       | A video link that isn't a string          | `video_url`: `5`                                | `Потрібен текст: video_url`                        | yes         |
| API-1325 | P3       | Homework that isn't a string              | `homework`: `5`                                 | `Потрібен текст: homework`                         | yes         |
| API-1326 | P3       | A chapter body that isn't an object       | the whole base body inside a JSON array         | `Потрібен JSON-об’єкт` [A JSON object is required] | yes         |

#### 10.2. Valid chapter values are stored (data-driven)

**Setup:** an own course, created through the API.

**Steps:**

1. Send `POST …/chapters` with the row's body
    - expect: status 201
2. Read `GET /api/admin/courses/<courseId>/chapters/<chapterId>`
    - expect: status 200, `chapter` has the stored values from the table

| ID       | Priority | Scenario name                           | Sent                                                                                                                                                                                            | Stored                                                                                        | Implemented |
| -------- | -------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ----------- |
| API-1327 | P2       | An `http` video link is accepted        | `title`: `QA Chapter`, `video_url`: `http://example.test/a.mp4`                                                                                                                                 | `video_url` as sent                                                                           | yes         |
| API-1328 | P3       | A scheme in capitals is accepted        | `title`: `QA Chapter`, `video_url`: `HTTPS://EXAMPLE.TEST/A.MP4`                                                                                                                                | `video_url` as sent                                                                           | yes         |
| API-1329 | P3       | The shortest chapter gets the defaults  | only `title`: `Яя` with 2 spaces on each side                                                                                                                                                   | `title`: `Яя`; `notes`, `video_url` and `homework`: empty; `published: 0`                     | yes         |
| API-1330 | P3       | The longest chapter values are accepted | `title`: 180 characters with 2 spaces on each side; `notes`: 60000 and `homework`: 10000 characters, the first and last are spaces; `video_url`: an `https://` link of 2000; `published: false` | `title` without the outer spaces; `notes`, `homework` and `video_url` as sent; `published: 0` | yes         |

### 11. Exercise field validation

**Start:** API · `POST …/chapters/:chapterId/exercises`, `PATCH …/exercises/:exerciseId`
**File:** `tests/api/admin-chapters/exercise-validation.spec.ts`
**Tags:** `@api`, `@admin-chapters`
**Notes:** the sender is the admin. Base `quiz`: `{"title":"QA Quiz","kind":"QUIZ","prompt":"p","options":["a","b"],"answer":0}`. Base `code`: `{"title":"QA Code","kind":"CODE","prompt":"p","tests":[{"input":[1],"expected":1}]}`.

#### 11.1. An invalid exercise is rejected and nothing is saved (data-driven)

**Setup:** an own course with one chapter with a quiz, created through the API.

**Steps:**

1. Read `GET /api/admin/courses/<courseId>/chapters/<chapterId>`
    - expect: status 200, one exercise
2. Send `POST …/exercises` with the row's body
    - expect: status 400 and the error from the table
3. Send `PATCH …/exercises/<quizId>` with the same body
    - expect: status 400 and the error from the table
4. Read `GET /api/admin/courses/<courseId>/chapters/<chapterId>`
    - expect: the response is the same as in step 1

| ID       | Priority | Scenario name                         | Base   | Change                        | Error                                                | Implemented |
| -------- | -------- | ------------------------------------- | ------ | ----------------------------- | ---------------------------------------------------- | ----------- |
| API-1331 | P2       | A quiz with 1 option                  | `quiz` | `options`: `["a"]`            | `Додайте 2–8 варіантів і правильний номер відповіді` | yes         |
| API-1332 | P2       | A quiz with 9 options                 | `quiz` | `options`: 9 strings          | `Додайте 2–8 варіантів і правильний номер відповіді` | yes         |
| API-1333 | P2       | An answer that points at no option    | `quiz` | `answer`: `2`                 | `Додайте 2–8 варіантів і правильний номер відповіді` | yes         |
| API-1334 | P2       | A JavaScript exercise without tests   | `code` | `tests`: `[]`                 | `Додайте хоча б один тест для solve(...args)`        | yes         |
| API-1335 | P2       | A JavaScript exercise with 31 tests   | `code` | `tests`: 31 tests             | `Не більше 30 елементів: tests`                      | yes         |
| API-1336 | P2       | A test with 11 inputs                 | `code` | `input`: 11 values            | `Не більше 10 елементів: tests.0.input`              | yes         |
| API-1337 | P2       | An exercise title of 1 character      | `quiz` | `title`: `a`                  | `Назва — щонайменше 2 символи`                       | yes         |
| API-1338 | P2       | An exercise title over 180 characters | `quiz` | `title`: 181 characters       | `Не більше 180 символів: title`                      | yes         |
| API-1339 | P2       | An empty task                         | `quiz` | `prompt`: empty               | `Поле не може бути порожнім: prompt`                 | yes         |
| API-1340 | P2       | A task over 10000 characters          | `quiz` | `prompt`: 10001 characters    | `Не більше 10000 символів: prompt`                   | yes         |
| API-1341 | P2       | A blank option                        | `quiz` | `options`: `["a","  "]`       | `Поле не може бути порожнім: options.1`              | yes         |
| API-1342 | P2       | An option over 1000 characters        | `quiz` | `options[1]`: 1001 characters | `Не більше 1000 символів: options.1`                 | yes         |
| API-1343 | P2       | Starter code over 20000 characters    | `code` | `starter`: 20001 characters   | `Не більше 20000 символів: starter`                  | yes         |
| API-1344 | P3       | 9 options of a JavaScript exercise    | `code` | `options`: 9 strings          | `Додайте 2–8 варіантів і правильний номер відповіді` | yes         |
| API-1345 | P3       | A negative answer                     | `quiz` | `answer`: `-1`                | `Число має бути не менше 0: answer`                  | yes         |
| API-1346 | P3       | An answer over 7                      | `quiz` | `answer`: `8`                 | `Число має бути не більше 7: answer`                 | yes         |
| API-1347 | P3       | An answer that isn't a whole number   | `quiz` | `answer`: `0.5`               | `Потрібне ціле число: answer`                        | yes         |
| API-1348 | P3       | An answer that isn't a number         | `quiz` | `answer`: `"0"`               | `Потрібне число: answer`                             | yes         |
| API-1349 | P3       | An exercise without a type            | `quiz` | no `kind`                     | `Обов’язкове поле: kind`                             | yes         |
| API-1350 | P3       | An unknown type                       | `quiz` | `kind`: `TEXT`                | `Потрібне одне зі значень QUIZ, CODE: kind`          | yes         |
| API-1351 | P3       | Options that aren't a list            | `quiz` | `options`: `"a"`              | `Потрібен масив: options`                            | yes         |
| API-1352 | P3       | Tests that aren't a list              | `code` | `tests`: `"x"`                | `Потрібен масив: tests`                              | yes         |
| API-1353 | P3       | A test without `input`                | `code` | `tests`: `[{"expected":1}]`   | `Обов’язкове поле: tests.0.input`                    | yes         |
| API-1354 | P3       | A test without `expected`             | `code` | `tests`: `[{"input":[]}]`     | `Обов’язкове поле: tests.0.expected`                 | yes         |
| API-1359 | P3       | An option that isn't a string         | `quiz` | `options`: `[1,"b"]`          | `Потрібен текст: options.0`                          | yes         |
| API-1360 | P3       | A test that isn't an object           | `code` | `tests`: `[5]`                | `Потрібен JSON-об’єкт: tests.0`                      | yes         |

#### 11.2. Values at the limits are accepted (data-driven)

**Setup:** an own course with one chapter, created through the API.

**Steps:**

1. Send `POST …/exercises` with the row's body
    - expect: status 201
2. Read `GET /api/admin/courses/<courseId>/chapters/<chapterId>`
    - expect: status 200, the exercise has the stored values from the table; `options` and `tests` are JSON strings

| ID       | Priority | Scenario name                                | Sent                                                                                                                                   | Stored                                                                               | Implemented |
| -------- | -------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------- |
| API-1355 | P2       | A quiz with 2 options and the shortest texts | base `quiz` with `title`: `Яя` with spaces around; `prompt`: `p`; `options`: `[" a ","b"]`; `answer`: `1`                              | `title`: `Яя`; `options`: `a`, `b`; `answer: 1`                                      | yes         |
| API-1356 | P2       | A quiz with 8 options and the longest texts  | base `quiz` with `title`: 180 characters; `prompt`: 10000; 8 `options`, the first of 1000 characters with spaces around; `answer`: `7` | the title and the task as sent; 8 options, the first of 1000 characters; `answer: 7` | yes         |
| API-1357 | P3       | The largest JavaScript exercise              | base `code` with `starter`: 20000 characters; 30 tests, each with 10 inputs                                                            | `starter` of 20000 characters; 30 tests with 10 inputs                               | yes         |
| API-1358 | P3       | The smallest JavaScript exercise             | base `code` with `tests`: `[{"input":[],"expected":null}]`, without `starter`                                                          | `starter`: empty; the one test                                                       | yes         |

## Findings

### Possible app bugs

- B7, confirmed by the user on 2026-12-27: silent cut in the chapter and exercise forms (E2E-1320 to E2E-1326). The fields have `maxlength` (chapter title 180, also in `Новий розділ`; notes 60000; homework 10000; exercise title 180, task 10000, starter code 20000), so longer input is cut without a message and saved with `Збережено`. `lms.md` §Керування розділами і вправами says that these forms don't cut long values: they show the API's error text and save nothing. The video link and the options have no `maxlength` and already show the error.
- B8, confirmed by the user on 2026-12-27: every successful save of an exercise resets its results, even without changes (E2E-1327, API-1361, API-1362). `lms.md` §Збереження вправи: only a changed stored value resets them; outer spaces that are trimmed and the formatting of the JSON aren't changes.

### Corrections for `dojo-lms-business-context`

- None. What was wrong or missing was changed on 2026-12-27.

### Open questions

All decided by the user on 2026-12-27 and documented in app commit `6cc592d`, `lms.md` §Керування розділами і вправами:

- Cancelling a delete confirm sends nothing and changes nothing (F-117, E2E-1316 to E2E-1319), and the confirm texts are as the tests check them.
- Deleting a chapter also removes the homework sent for it, whatever its status; deleting an exercise removes only it and its results (E2E-1314, E2E-1315, API-1302, API-1365). The confirm of a chapter doesn't name the homework; that is intended.
- After deleting a chapter the admin lands on the course page; after deleting an exercise they stay on the chapter page.
- The order buttons move an item by one place and save at once, the first item has no `↑` and the last no `↓`, and students get both orders and keep their results (E2E-1302, E2E-1313).
- `Нова вправа` stays open with its values after adding (E2E-1305); another click adds the same exercise again.
