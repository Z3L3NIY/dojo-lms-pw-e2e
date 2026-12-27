# Lesson Test Plan

## Application Overview

The lesson page `/learn/:courseId/:chapterId` is where an enrolled student studies a chapter. It has the chapter list, the chapter's title, tabs for the materials the chapter has (`Конспект` [Notes], `Відео` [Video], `ДЗ` [Homework], `Вправи` [Exercises]), a read mark for the notes and links to the neighbouring chapters. The admin's Markdown is rendered there and on the public course page, so raw HTML in it must never run. This is the student's daily page: if the notes, the tabs or the navigation break, nobody can learn.

Tests of other areas already cover parts of this. Markdown formatting of the course description (E2E-0601) and plain notes of an enrolled student (E2E-0603); `Ви записані на курс.` [You are enrolled] in a course without published chapters (E2E-0605); previous and next chapter, the chapter list's titles and a draft chapter (E2E-1105); undoing the read mark and the dashboard percent (E2E-1025), and the effect of the mark on completion (the completion specs); no `ДЗ` tab for blank homework (E2E-0903); the student's homework answer shown as plain text (E2E-0901) and the admin's comment with line breaks (E2E-0909); quizzes and JavaScript exercises inside the tab `Вправи` (E2E-0801 to E2E-0814). Who may open a lesson and send progress is covered by the access-control and drafts specs, API included, so this plan has no API scenarios. Course files in the lesson belong to the files run, and server validation of `done` to the API contract run.

## Test Scenarios

### 1. Lesson content

**Start:** `/learn/:courseId/:chapterId` · new student (`signedInStudent`)
**File:** `tests/e2e/lesson/lesson-content.spec.ts`
**Tags:** `@e2e`, `@lesson`
**Notes:** every test creates its course through the API with `createEnrolledCourse`, with one published chapter. `<html>` is these three paragraphs, separated by empty lines: `<script>document.title='XSS'</script>`, `<img src="x" onerror="document.title='XSS'">` and `Текст <b>жирний</b> тут`.

#### 1.1. [E2E-1201] Student reads notes formatted from Markdown

**Priority:** P1
**Implemented:** yes
**Setup:** the chapter's notes are `## Підзаголовок`, a list with `- перший пункт` and `- другий пункт`, the paragraph `**Важливо:** тест.`, the paragraph `[Документація](https://playwright.dev)` the paragraph ``Команда `npm test`.`` and a table with the header row `| Дія | Клавіша |`, the row `| --- | --- |` and the row `| Вперед | Tab |`, separated by empty lines.

**Steps:**

1. Open the lesson
    - expect: the tab `Конспект` [Notes] is selected
    - expect: its panel has the level 2 heading `Підзаголовок`
    - expect: the panel's list items are `перший пункт` and `другий пункт`
    - expect: `Важливо:` is bold (role `strong`)
    - expect: the link `Документація` has `href="https://playwright.dev"`
    - expect: `npm test` is in a `code` element
    - expect: the panel has a table with the column headers `Дія` [Action] and `Клавіша` [Key] and the cells `Вперед` [Forward] and `Tab`
    - expect: the panel doesn't contain `##`, `**`, `|` or a backtick

#### 1.2. Raw HTML in a lesson is shown as text and never runs (data-driven)

**Priority:** P1
**Setup:** the chapter's notes and homework are `<html>`, and it has the quiz `Квіз` with the prompt `<html>`, the options `Так` and `Ні`, and the answer 0.

**Steps:**

1. Open the lesson and the tab from the table
    - expect: the place from the table contains the texts `<script>document.title='XSS'</script>`, `<img src="x" onerror="document.title='XSS'">` and `Текст <b>жирний</b> тут`, exactly as typed
    - expect: the place has no `script`, `img` or `b` element
    - expect: the page title is still `Dojo LMS Lite`

| ID       | Priority | Scenario name                                   | Tab        | Place                       | Implemented |
| -------- | -------- | ----------------------------------------------- | ---------- | --------------------------- | ----------- |
| E2E-1202 | P1       | Raw HTML in notes is shown as text              | `Конспект` | the tab panel               | yes         |
| E2E-1203 | P1       | Raw HTML in a homework task is shown as text    | `ДЗ`       | the tab panel               | yes         |
| E2E-1204 | P1       | Raw HTML in an exercise prompt is shown as text | `Вправи`   | the exercise card of `Квіз` | yes         |

#### 1.3. [E2E-1205] A chapter without notes says that they are being prepared

**Priority:** P3
**Implemented:** yes
**Setup:** the chapter has no notes, video, homework or exercises.

**Steps:**

1. Open the lesson
    - expect: the panel `Конспект` has the text `Конспект ще готується.` [The notes are being prepared]
    - expect: the button `Позначити як прочитане` [Mark as read] is visible

#### 1.4. [E2E-1225] A `javascript:` link in notes never runs

**Priority:** P1
**Implemented:** yes
**Setup:** the chapter's notes are `[Посилання](javascript:void(document.title='XSS'))`.

**Steps:**

1. Open the lesson
    - expect: the panel `Конспект` has the link `Посилання` [Link], and its `href` doesn't contain `javascript:`
2. Click `Посилання`
    - expect: the URL is still `/learn/<courseId>/<chapterId>`
    - expect: the page title is still `Dojo LMS Lite`

#### 1.5. [E2E-1226] Blank notes count as no notes

**Priority:** P3
**Implemented:** yes
**Possible bug:** B5, notes of only whitespace leave the tab `Конспект` empty
**Setup:** the chapter's notes are a space, a line break, a tab and a space, and it has no other materials.

**Steps:**

1. Open the lesson
    - expect: the button `Позначити як прочитане` is visible
    - expect: the panel `Конспект` has the text `Конспект ще готується.`

### 2. Read mark

**Start:** `/learn/:courseId/:chapterId` · new student (`signedInStudent`)
**File:** `tests/e2e/lesson/read-mark.spec.ts`
**Tags:** `@e2e`, `@lesson`
**Notes:** after a click on either button, wait until the server has answered before the reload.

#### 2.1. [E2E-1206] Student marks a chapter as read and undoes it, and both survive a reload

**Priority:** P1
**Implemented:** yes
**Setup:** `createEnrolledCourse` with the published chapters `Перший` and `Другий`.

**Steps:**

1. Open the lesson of `Перший`
    - expect: the button `Позначити як прочитане` is visible
    - expect: the text `✓ Конспект прочитано` [Notes read] isn't there
2. Click `Позначити як прочитане`
    - expect: the button `Скасувати позначку прочитання` [Undo the read mark] and the text `✓ Конспект прочитано` are visible
    - expect: the button `Позначити як прочитане` is gone
3. Reload the page
    - expect: the button `Скасувати позначку прочитання` and the text `✓ Конспект прочитано` are visible
4. Click `Наступний розділ →` [Next chapter]
    - expect: the level 1 heading is `Другий`
    - expect: the button `Позначити як прочитане` is visible and `✓ Конспект прочитано` isn't
5. Click `← Попередній розділ` [Previous chapter]
    - expect: the level 1 heading is `Перший`
    - expect: the text `✓ Конспект прочитано` is visible
6. Click `Скасувати позначку прочитання`
    - expect: the button `Позначити як прочитане` is visible and `✓ Конспект прочитано` is gone
7. Reload the page
    - expect: the button `Позначити як прочитане` is visible and `✓ Конспект прочитано` isn't

### 3. Tabs for the chapter's materials

**Start:** `/learn/:courseId/:chapterId` · new student (`signedInStudent`)
**File:** `tests/e2e/lesson/material-tabs.spec.ts`
**Tags:** `@e2e`, `@lesson`
**Notes:** the tabs are in the tablist `Матеріали розділу` [Chapter materials]. The video URL is `https://video.example.test/lesson.mp4`; requests to `video.example.test` are stubbed.

#### 3.1. A lesson has tabs only for the content it has (data-driven)

**Priority:** P2
**Setup:** `createEnrolledCourse` with one published chapter that has the materials from the table and nothing else.

**Steps:**

1. Open the lesson
    - expect: the tablist has exactly the tabs from the table, in this order
    - expect: the tab `Конспект` is selected

| ID       | Priority | Scenario name                           | Materials                        | Tabs                                | Implemented |
| -------- | -------- | --------------------------------------- | -------------------------------- | ----------------------------------- | ----------- |
| E2E-1207 | P2       | A chapter with no materials has one tab | none                             | `Конспект`                          | yes         |
| E2E-1208 | P2       | A video adds the video tab              | a video URL                      | `Конспект`, `Відео`                 | yes         |
| E2E-1209 | P2       | Homework adds the homework tab          | homework                         | `Конспект`, `ДЗ`                    | yes         |
| E2E-1210 | P2       | An exercise adds the exercises tab      | one quiz                         | `Конспект`, `Вправи`                | yes         |
| E2E-1211 | P2       | All materials give four tabs in order   | a video URL, homework and a quiz | `Конспект`, `Відео`, `ДЗ`, `Вправи` | yes         |

### 4. Lesson tabs with the keyboard

**Start:** `/learn/:courseId/:chapterId` · new student (`signedInStudent`)
**File:** `tests/e2e/lesson/tab-keyboard.spec.ts`
**Tags:** `@e2e`, `@lesson`
**Notes:** every test uses `createEnrolledCourse` with one published chapter `Перший розділ`. Tabs are in the tablist `Матеріали розділу`. The video URL is `https://video.example.test/lesson.mp4`; requests to `video.example.test` are stubbed.

#### 4.1. [E2E-1212] Arrow keys, Home and End move the focus without opening a tab

**Priority:** P2
**Implemented:** yes
**Setup:** the chapter has a video URL, homework and a quiz, and no notes.

**Steps:**

1. Open the lesson and move the focus to the tab `Конспект`
    - expect: `Конспект` is focused and selected
    - expect: every tab's `aria-controls` is the ID of an element with role `tabpanel`; the panels of the three closed tabs are hidden and empty
2. Press `ArrowRight`
    - expect: `Відео` is focused; `Конспект` is still selected
3. Press `End`
    - expect: `Вправи` is focused; `Конспект` is still selected
4. Press `ArrowRight`
    - expect: `Конспект` is focused
5. Press `ArrowLeft`
    - expect: `Вправи` is focused
6. Press `Home`
    - expect: `Конспект` is focused and selected, and its panel is visible
7. Press `Shift+ArrowRight`, then `Control+End`
    - expect: `Конспект` is still focused and selected

#### 4.2. Enter and Space open the focused tab (data-driven)

**Priority:** P2
**Setup:** the chapter has homework `Здайте` and no notes, video or exercises.

**Steps:**

1. Open the lesson, move the focus to the tab `Конспект` and press `ArrowRight`
    - expect: `ДЗ` is focused and `Конспект` is selected
2. Press the key from the table
    - expect: `ДЗ` is selected and still focused
    - expect: the panel `ДЗ` shows `Здайте`
    - expect: the panel `Конспект` is hidden

| ID       | Priority | Scenario name               | Key     | Implemented |
| -------- | -------- | --------------------------- | ------- | ----------- |
| E2E-1213 | P2       | Enter opens the focused tab | `Enter` | yes         |
| E2E-1214 | P2       | Space opens the focused tab | `Space` | yes         |

#### 4.3. [E2E-1215] Opening another tab discards unsent text, moving the focus doesn't

**Priority:** P2
**Implemented:** yes
**Setup:** the chapter has homework `Здайте`, the quiz `Квіз` (options `Так` and `Ні`, answer 0) and a JavaScript exercise with the starter `function solve() {}`.

**Steps:**

1. Open the lesson and the tab `ДЗ`, and type `Ненадіслана відповідь` in the textbox `Відповідь або посилання` [Answer or link]
2. Move the focus to the tab `ДЗ` and press `ArrowRight`, `Home`, `End` and `ArrowLeft`
    - expect: `ДЗ` is still selected
    - expect: the textbox has `Ненадіслана відповідь`
3. Click the tab `Конспект`, then the tab `ДЗ`
    - expect: the textbox is empty
4. Click the tab `Вправи`, choose the radio `Ні` and replace the code in the textbox `JavaScript` with `// не надіслано`
    - expect: the radio `Ні` is checked and the textbox has `// не надіслано`
5. Move the focus to the tab `Вправи` and press `ArrowRight`, `Home`, `End` and `ArrowLeft`
    - expect: `Вправи` is still selected, the radio `Ні` is checked and the textbox has `// не надіслано`
6. Click the tab `Конспект`, then the tab `Вправи`
    - expect: the textbox has `function solve() {}`
    - expect: no radio is checked, and the button `Перевірити відповідь` [Check the answer] is disabled

#### 4.4. [E2E-1216] Tab enters the tab list on the open tab and leaves it from any tab

**Priority:** P3
**Implemented:** yes
**Setup:** the chapter has homework `Здайте` and no notes.

**Steps:**

1. Open the lesson and move the focus to the tab `Конспект`
    - expect: `Конспект` is focused and selected
2. Press `ArrowRight`, then `Tab`
    - expect: the button `Позначити як прочитане` is focused
3. Press `Shift+Tab`
    - expect: the open tab `Конспект` is focused
4. Press `ArrowRight`, then `Shift+Tab`
    - expect: the chapter list's link `1. Перший розділ` is focused
5. Press `Tab`
    - expect: the open tab `Конспект` is focused

### 5. Video

**Start:** `/learn/:courseId/:chapterId` · new student (`signedInStudent`)
**File:** `tests/e2e/lesson/video.spec.ts`
**Tags:** `@e2e`, `@lesson`
**Notes:** stub every request to `video.example.test` before opening the page; no test loads a real video. Check attributes only. The player is the `video` element in the panel `Відео`.

#### 5.1. A direct video link gets a player and a link to a new tab (data-driven)

**Priority:** P2
**Setup:** `createEnrolledCourse` with one published chapter whose video URL is the one from the table.

**Steps:**

1. Open the lesson and the tab `Відео`
    - expect: the panel has a `video` element with `src` = the URL and the `controls` attribute
    - expect: the link `Відкрити відео →` [Open the video] has `href` = the URL and `target="_blank"`

| ID       | Priority | Scenario name           | URL                                      | Implemented |
| -------- | -------- | ----------------------- | ---------------------------------------- | ----------- |
| E2E-1217 | P2       | MP4 link gets a player  | `https://video.example.test/lesson.mp4`  | yes         |
| E2E-1218 | P2       | WebM link gets a player | `https://video.example.test/lesson.webm` | yes         |
| E2E-1219 | P2       | Ogg link gets a player  | `https://video.example.test/lesson.ogg`  | yes         |

#### 5.2. [E2E-1220] Another video link gets no player, only a link to a new tab

**Priority:** P2
**Implemented:** yes
**Setup:** `createEnrolledCourse` with one published chapter whose video URL is `https://video.example.test/watch?v=demo`.

**Steps:**

1. Open the lesson and the tab `Відео`
    - expect: the link `Відкрити відео →` has `href="https://video.example.test/watch?v=demo"` and `target="_blank"`
    - expect: the panel has no `video` element

#### 5.3. [E2E-1227] A direct link with a `#` part gets a player

**Priority:** P2
**Implemented:** yes
**Possible bug:** B4, the player check looks at the whole URL, not only its path
**Setup:** `createEnrolledCourse` with one published chapter whose video URL is `https://video.example.test/a.mp4#t=5`.

**Steps:**

1. Open the lesson and the tab `Відео`
    - expect: the link `Відкрити відео →` has `href="https://video.example.test/a.mp4#t=5"` and `target="_blank"`
    - expect: the panel has a `video` element with `src="https://video.example.test/a.mp4#t=5"` and the `controls` attribute

#### 5.4. [E2E-1228] A page link with a file name in the query gets no player

**Priority:** P2
**Implemented:** yes
**Possible bug:** B4, the player check looks at the whole URL, not only its path
**Setup:** `createEnrolledCourse` with one published chapter whose video URL is `https://video.example.test/watch?file=a.mp4`.

**Steps:**

1. Open the lesson and the tab `Відео`
    - expect: the link `Відкрити відео →` has `href="https://video.example.test/watch?file=a.mp4"` and `target="_blank"`
    - expect: the panel has no `video` element

### 6. Chapter navigation

**Start:** `/learn/:courseId/:chapterId` · new student (`signedInStudent`)
**File:** `tests/e2e/lesson/chapter-navigation.spec.ts`
**Tags:** `@e2e`, `@lesson`
**Notes:** the chapter list is the `complementary` block with the heading `Розділи` [Chapters]; its links are named `<number>. <title>`. The current chapter is the link with `aria-current="page"`.

#### 6.1. [E2E-1221] Student opens a chapter from the chapter list

**Priority:** P2
**Implemented:** yes
**Setup:** `createEnrolledCourse` with the published chapters `Перший` (notes `Конспект першого`, homework `Здайте`), `Другий` and `Третій` (notes `Конспект третього`).

**Steps:**

1. Open the lesson of `Перший`
    - expect: the level 1 heading is `Перший`
    - expect: the link `Наступний розділ →` is visible and there is no link `← Попередній розділ`
    - expect: in the chapter list only `1. Перший` is marked as the current chapter
2. Click the tab `ДЗ`
    - expect: `ДЗ` is selected
3. Click `3. Третій` in the chapter list
    - expect: the URL is `/learn/<courseId>/<thirdChapterId>`
    - expect: the level 1 heading is `Третій`
    - expect: the tab `Конспект` is selected and its panel shows `Конспект третього`
    - expect: in the chapter list only `3. Третій` is marked as the current chapter
4. Click `1. Перший` in the chapter list
    - expect: the level 1 heading is `Перший` and the panel `Конспект` shows `Конспект першого`
    - expect: in the chapter list only `1. Перший` is marked as the current chapter

#### 6.2. [E2E-1222] The last chapter leads to the results

**Priority:** P2
**Implemented:** yes
**Setup:** `createEnrolledCourse` with the published chapters `Перший` and `Другий`.

**Steps:**

1. Open the lesson of `Другий`
    - expect: the link `← Попередній розділ` is visible
    - expect: the link `До результатів →` [To the results] is visible and there is no link `Наступний розділ →`
2. Click `До результатів →`
    - expect: the URL is `/dashboard`
    - expect: the level 1 heading is `Моє навчання` [My learning]

### 7. Course page content

**Start:** `/courses/:courseId` · guest
**File:** `tests/e2e/lesson/course-page-content.spec.ts`
**Tags:** `@e2e`, `@lesson`
**Notes:** `<html>` is these three paragraphs, separated by empty lines: `<script>document.title='XSS'</script>`, `<img src="x" onerror="document.title='XSS'">` and `Текст <b>жирний</b> тут`.

#### 7.1. [E2E-1223] Raw HTML in a course description is shown as text

**Priority:** P1
**Implemented:** yes
**Setup:** the admin creates through the API a published course with a unique title and the description `<html>`.

**Steps:**

1. Open the course page
    - expect: the rendered description contains the texts `<script>document.title='XSS'</script>`, `<img src="x" onerror="document.title='XSS'">` and `Текст <b>жирний</b> тут`, exactly as typed
    - expect: the description has no `script`, `img` or `b` element
    - expect: the page title is still `Dojo LMS Lite`

#### 7.2. [E2E-1224] A course without published chapters says that they are being prepared

**Priority:** P3
**Implemented:** yes
**Setup:** `createCourse` with one draft chapter `Чернетка розділу`.

**Steps:**

1. Open the course page
    - expect: the heading `Програма курсу` [Course programme] is visible
    - expect: the text `Розділи ще готуються.` [Chapters are being prepared] is visible
    - expect: the text `Чернетка розділу` isn't on the page

## Findings

### Possible app bugs

Both are confirmed by the user on 2026-12-27.

- B4 in `known-issues.md` (E2E-1227, E2E-1228). `lms.md` §Основні правила: a video URL is direct if its path ends in `.mp4`, `.webm` or `.ogg`; the query and the part after `#` don't count. The app looks at the whole URL: `https://video.example.test/a.mp4#t=5` gets no player, and `https://video.example.test/watch?file=a.mp4` gets one. To reproduce, save the URL as a chapter's `video_url` and open the tab `Відео`.
- B5 in `known-issues.md` (E2E-1226). `lms.md` §Вкладки розділу: notes of only spaces, tabs or line breaks count as no notes, so the tab says `Конспект ще готується.` The app shows only the button `Позначити як прочитане`. To reproduce, save a chapter whose `notes` are a space and open the lesson.

### Corrections for `dojo-lms-business-context`

- None.

### Open questions

- None. Answered by `lms.md` (app commit `9ba8ca6`): §Основні правила (direct video URLs and the link for every video; raw HTML, `javascript:` links, tables and headings in Markdown), §Сторінка курсу (no published chapters), §Вкладки розділу (a chapter without notes and its read mark) and §Навігація між розділами (the chapter list, the current chapter, and the links at both ends).

Documented, but not tested, by the user's decision on 2026-12-27: `# Заголовок` in Markdown adds a second level 1 heading to the page.
