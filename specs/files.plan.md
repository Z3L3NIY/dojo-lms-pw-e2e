# Course Files Test Plan

## Application Overview

The admin adds course materials in the block `Матеріали курсу` [Course materials] of the admin course page and deletes them after a confirm. Enrolled students find the files in the lessons of the course and download them. A file has 1 byte to 5 MiB and one of the types PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP, and it is always downloaded as an attachment, so an uploaded file never opens as a page of the app. If this fails, students miss their materials, get broken files, or an outdated or private file stays available.

Tests of other areas already cover parts of this. Guests, students and requests from a foreign origin can't upload or delete, and guests can't download (API-0710, API-0711, API-0723, API-0736, API-0737, API-0753, API-0754); the upload without `Origin` is rejected (API-0770). A student who isn't enrolled can't download (API-0775). A file can't be downloaded or deleted through another course's URL, and the other course keeps it (API-0781, API-0793). Public course responses don't reveal files (API-0796, API-0797). The admin downloads a file of a draft course without enrolling (API-0798). Dismissing the confirm of `Видалити файл` [Delete file] keeps the file (E2E-1318). Downloads end after a revoke (API-1401), and while a course is a draft (API-1106, API-1107). Deleting a course removes its files (API-0502). The empty materials block of a new course is E2E-0509.

## Test Scenarios

### 1. Uploading a file on the admin course page

**Start:** `/admin/courses/<courseId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/files/upload-file.spec.ts`
**Tags:** `@e2e`, `@files`
**Notes:** each test has its own published course, created through the API. The block with the heading `Матеріали курсу` [Course materials] has the file field `Файл до 5 MB` [File up to 5 MB], the button `Додати файл` [Add file] and one list item per file: a link with the file's name and the button `Видалити файл` [Delete file]. An upload shows no `Збережено` status: wait for the link. Files are chosen from a buffer in memory. 1 MiB is 1 048 576 bytes.

#### 1.1. [E2E-1501] Admin uploads a file, and an enrolled student finds it in every lesson

**Priority:** P1
**Implemented:** yes
**Setup:** two published chapters `Перший` and `Другий`, and a new student (`registeredStudent`), enrolled, who looks at the lessons in a second browser (`openBrowserAs`). All through the API.
**Notes:** in the lesson, the files are in the same block as the chapter list, under the heading `Файли курсу` [Course files], and each link's name ends with `↓`.

**Steps:**

1. As the student, open `/learn/<courseId>/<chapterId>` of `Перший`
    - expect: the level 1 heading is `Перший`, and there is no heading `Файли курсу`
2. As the admin, open the admin course page
    - expect: the block `Матеріали курсу` has no list items
3. Choose `material.txt` with the content `material` in `Файл до 5 MB` and click `Додати файл`
    - expect: the block has one list item, with the link `material.txt` and the button `Видалити файл`
    - expect: the field `Файл до 5 MB` is empty
4. Reload the page
    - expect: the link `material.txt` is still there
5. As the student, reload the lesson
    - expect: the heading `Файли курсу` is visible, with the link `material.txt ↓`
6. As the student, click `2. Другий` in the block `Розділи` [Chapters]
    - expect: the level 1 heading is `Другий`
    - expect: the link `material.txt ↓` is visible

#### 1.2. The form rejects an empty or too large file without sending it (data-driven)

**Steps:**

1. Open the admin course page
    - expect: the block `Матеріали курсу` has no list items
2. Choose the file from the table in `Файл до 5 MB` and click `Додати файл`
    - expect: the block shows the alert `Файл має бути від 1 байта до 5 MB` [The file must be from 1 byte to 5 MB]
    - expect: no `POST` request to `/api/courses/<courseId>/attachments` was sent
    - expect: the button `Додати файл` is enabled, and the block has no list items
3. Choose `material.txt` with the content `material` instead, and click `Додати файл`
    - expect: the link `material.txt` appears, and it is the only list item

| ID       | Priority | Scenario name                                    | File                             | Implemented |
| -------- | -------- | ------------------------------------------------ | -------------------------------- | ----------- |
| E2E-1502 | P2       | Empty file is rejected in the form               | `empty.txt`, 0 bytes             | yes         |
| E2E-1503 | P2       | File of 5 MiB and 1 byte is rejected in the form | `too-large.txt`, 5 242 881 bytes | yes         |

#### 1.3. [E2E-1504] A file of exactly 5 MiB is uploaded

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open the admin course page
    - expect: the block `Матеріали курсу` has no list items
2. Choose `full.zip` of 5 242 880 bytes in `Файл до 5 MB` and click `Додати файл`
    - expect: the link `full.zip` appears in the block
    - expect: the block has no alert

#### 1.4. [E2E-1505] A file type that isn't allowed shows the server's error and adds nothing

**Priority:** P3
**Implemented:** yes
**Notes:** the server's 400 response is logged as a console error. The field's `accept` list doesn't stop a test from choosing the file.

**Steps:**

1. Open the admin course page
    - expect: the block `Матеріали курсу` has no list items
2. Choose `tool.exe` with the content `material` in `Файл до 5 MB` and click `Додати файл`
    - expect: the block shows the alert `Дозволено PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP` [Allowed: PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP]
    - expect: the field still holds `tool.exe`, and the button `Додати файл` is enabled
    - expect: the block has no list items
3. Reload the page
    - expect: the block has no list items

#### 1.5. [E2E-1509] Files are listed by name in character code order

**Priority:** P3
**Implemented:** yes
**Setup:** one published chapter, the files `Конспект.txt`, `a-first.md` and `ONE.PNG`, uploaded in this order, and a new student (`registeredStudent`), enrolled, who looks at the lesson in a second browser (`openBrowserAs`). All through the API.

**Steps:**

1. Open the admin course page
    - expect: the links in the block `Матеріали курсу` are `ONE.PNG`, `a-first.md` and `Конспект.txt`, in this order
2. As the student, open `/learn/<courseId>/<chapterId>`
    - expect: the links under `Файли курсу` are `ONE.PNG ↓`, `a-first.md ↓` and `Конспект.txt ↓`, in this order

### 2. Downloading a file from a lesson

**Start:** `/learn/<courseId>/<chapterId>` · new student (`signedInStudent`)
**File:** `tests/e2e/files/download-file.spec.ts`
**Tags:** `@e2e`, `@files`
**Notes:** each test has its own published course with one published chapter and the file from its setup, and the student is enrolled, all through the API. The link in the lesson is the file's name followed by `↓`. Check the download's suggested file name and its content.

#### 2.1. [E2E-1506] Student downloads a file with its Ukrainian name and unchanged content

**Priority:** P1
**Implemented:** yes
**Setup:** the file `Конспект №1.txt` with the content `Зміст конспекту`.

**Steps:**

1. Open the lesson
    - expect: the link `Конспект №1.txt ↓` is visible
2. Click the link
    - expect: a download starts with the file name `Конспект №1.txt`
    - expect: the downloaded content is `Зміст конспекту`
    - expect: the URL is still `/learn/<courseId>/<chapterId>`

#### 2.2. [E2E-1507] A file name with an apostrophe is kept at download

**Priority:** P2
**Implemented:** yes
**Known bug:** B9 in `known-issues.md`: the file is downloaded under its ID, without an extension. Use `test.fail()`.
**Setup:** the file `Пам'ятка.txt` (ASCII apostrophe `'`, U+0027) with the content `material`.

**Steps:**

1. Open the lesson
    - expect: the link `Пам'ятка.txt ↓` is visible
2. Click the link
    - expect: a download starts with the file name `Пам'ятка.txt`
    - expect: the downloaded content is `material`

### 3. Deleting a file on the admin course page

**Start:** `/admin/courses/<courseId>` · seeded admin (`signedInAs`)
**File:** `tests/e2e/files/delete-file.spec.ts`
**Tags:** `@e2e`, `@files`

#### 3.1. [E2E-1508] Admin deletes a file after the confirm, and it leaves the lesson

**Priority:** P2
**Implemented:** yes
**Setup:** a published course with one published chapter, the files `old.txt` and `kept.txt`, and a new student (`registeredStudent`), enrolled, who looks at the lesson in a second browser (`openBrowserAs`). All through the API.

**Steps:**

1. Open the admin course page
    - expect: the block `Матеріали курсу` [Course materials] has the links `old.txt` and `kept.txt`
2. As the student, open `/learn/<courseId>/<chapterId>`
    - expect: the links `old.txt ↓` and `kept.txt ↓` are visible
3. As the admin, click `Видалити файл` [Delete file] in the list item of `old.txt` and accept the confirm
    - expect: the confirm message is `Видалити old.txt?` [Delete old.txt?]
    - expect: the link `old.txt` is gone, and the link `kept.txt` is still there
4. Reload the admin page
    - expect: the block has one list item, with the link `kept.txt`
5. As the student, reload the lesson
    - expect: the link `kept.txt ↓` is visible, and there is no link `old.txt ↓`

### 4. Downloading a file through the API

**Start:** API · `GET /api/courses/:courseId/attachments/:fileId`
**File:** `tests/api/files/download.spec.ts`
**Tags:** `@api`, `@files`
**Notes:** each test has its own published course. The admin uploads, and a new student (`studentApi`), enrolled, downloads.

#### 4.1. A file is downloaded unchanged and always as an attachment (data-driven)

**Setup:** the course and the file from the table, uploaded with the multipart type from the table.

**Steps:**

1. Download the file as the student
    - expect: status 200
    - expect: `Content-Type` is `application/octet-stream`
    - expect: `Content-Disposition` starts with `attachment; filename*=UTF-8''`, and the URL-decoded rest is the file's name
    - expect: `X-Content-Type-Options` is `nosniff`, and `Cache-Control` is `private, no-store`
    - expect: the body's bytes equal the uploaded ones

| ID       | Priority | Scenario name                                   | Name              | Uploaded as | Content                           | Implemented |
| -------- | -------- | ----------------------------------------------- | ----------------- | ----------- | --------------------------------- | ----------- |
| API-1501 | P1       | HTML in a text file is downloaded, not rendered | `сторінка №1.txt` | `text/html` | `<script>alert(1)</script>`       | yes         |
| API-1502 | P1       | Binary content comes back byte for byte         | `picture.png`     | `image/png` | the 256 byte values from 0 to 255 | yes         |

#### 4.2. [API-1520] A name over 180 characters is shortened and keeps its extension

**Priority:** P2
**Implemented:** yes
**Known bug:** B10 in `known-issues.md`: the end of the whole name is cut, so it ends in `.tx`. Use `test.fail()`.
**Setup:** the course and a file with the content `material`, named 177 × `n` and `.txt` (181 characters).

**Steps:**

1. Download the file as the student
    - expect: status 200
    - expect: the URL-decoded name in `Content-Disposition` is 176 × `n` and `.txt` (180 characters)

#### 4.3. [API-1522] Slashes in a name are replaced with underscores

**Priority:** P3
**Implemented:** yes
**Setup:** the course and a file with the content `material`, named `dir/sub\x.txt`.

**Steps:**

1. Download the file as the student
    - expect: status 200
    - expect: the URL-decoded name in `Content-Disposition` is `dir_sub_x.txt`

### 5. Size and type limits of an upload

**Start:** API · `POST /api/courses/:courseId/attachments`
**File:** `tests/api/files/upload-limits.spec.ts`
**Tags:** `@api`, `@files`
**Notes:** the sender is the seeded admin (`adminApi`), with multipart field `file`. Each test has its own course. No endpoint lists files: "nothing is saved" means that the HTML of `GET /admin/courses/<courseId>` (status 200) doesn't contain the file's unique name. 1 MiB is 1 048 576 bytes.

#### 5.1. A file at a size limit is saved whole (data-driven)

**Steps:**

1. Upload a `.txt` file of the size from the table
    - expect: status 201, and the body has an `id`
2. Download the file as the admin
    - expect: status 200, and the body's bytes equal the uploaded ones

| ID       | Priority | Scenario name     | Size            | Implemented |
| -------- | -------- | ----------------- | --------------- | ----------- |
| API-1503 | P2       | 1 byte is enough  | 1 byte          | yes         |
| API-1504 | P2       | 5 MiB are allowed | 5 242 880 bytes | yes         |

#### 5.2. [API-1505] Every listed file type is accepted, in any letter case

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Upload a file with the content `material` for each of the names `file.pdf`, `file.txt`, `file.md`, `file.csv`, `file.json`, `file.png`, `file.jpg`, `file.jpeg`, `file.zip` and `FILE.PDF`, each as a step of its own
    - expect: status 201 for each, and the body has an `id`

#### 5.3. A file that isn't allowed is rejected and not saved (data-driven)

**Steps:**

1. Upload the file from the table
    - expect: status 400 and the error from the table
2. Read the admin course page
    - expect: its HTML doesn't contain the file's name

| ID       | Priority | Scenario name                         | File (the name gets a unique part) | Error                                                                                                | Implemented |
| -------- | -------- | ------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------- |
| API-1506 | P2       | Empty file is rejected                | `.txt`, 0 bytes                    | `Файл має бути від 1 байта до 5 MB` [The file must be from 1 byte to 5 MB]                           | yes         |
| API-1507 | P2       | File of 5 MiB and 1 byte is rejected  | `.txt`, 5 242 881 bytes            | `Файл має бути від 1 байта до 5 MB`                                                                  | yes         |
| API-1508 | P2       | HTML file is rejected                 | `.html`, content `material`        | `Дозволено PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP` [Allowed: PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP] | yes         |
| API-1509 | P2       | Only the last extension counts        | `.txt.exe`, content `material`     | `Дозволено PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP`                                                   | yes         |
| API-1510 | P2       | File without an extension is rejected | no extension, content `material`   | `Дозволено PDF, TXT, MD, CSV, JSON, PNG, JPG, ZIP`                                                   | yes         |

#### 5.4. [API-1511] A request body over 5 MiB + 8 KiB is rejected with 413

**Priority:** P3
**Implemented:** yes
**Notes:** send raw bytes with `Content-Type: multipart/form-data; boundary=x`: a valid form with one field `file`, a unique `.txt` name, and as much content as makes the whole body the stated size. Send nothing much larger: the server would reset the connection. `AttachmentController` has no request with a raw body yet.

**Steps:**

1. Send a body of exactly 5 251 072 bytes
    - expect: status 400, error `Файл має бути від 1 байта до 5 MB` (the body is read, and the file is too large)
2. Send a body of exactly 5 251 073 bytes
    - expect: status 413, error `Завеликий запит` [The request is too large]
3. Read the admin course page
    - expect: its HTML doesn't contain either file name

### 6. Rejected upload and delete requests

**Start:** API · `POST /api/courses/:courseId/attachments` and `DELETE /api/courses/:courseId/attachments/:fileId`
**File:** `tests/api/files/file-errors.spec.ts`
**Tags:** `@api`, `@files`
**Notes:** the sender is the seeded admin (`adminApi`), with the app's own `Origin`. `AttachmentController` has no request with a raw or JSON body yet.

#### 6.1. An upload without a file in a valid form is rejected (data-driven)

**Setup:** a course.

**Steps:**

1. Send the body from the table to the course's `attachments`
    - expect: status 400, error `Оберіть файл` [Choose a file]

| ID       | Priority | Scenario name                 | Body                                                                       | Implemented |
| -------- | -------- | ----------------------------- | -------------------------------------------------------------------------- | ----------- |
| API-1512 | P3       | File under another field name | multipart, the file `material.txt` in the field `upload`                   | yes         |
| API-1513 | P3       | Text instead of a file        | multipart, the field `file` with the text `material`                       | yes         |
| API-1514 | P3       | JSON instead of a form        | `{"file":"material"}` with `Content-Type: application/json`                | yes         |
| API-1515 | P3       | Broken multipart body         | the text `aaaaaaaaaa` with `Content-Type: multipart/form-data; boundary=x` | yes         |
| API-1516 | P3       | Empty body                    | none                                                                       | yes         |

#### 6.2. A file request for an unknown course is answered with 404 (data-driven)

**Steps:**

1. Send the request from the table with an unknown course ID
    - expect: status 404, error `Курс не знайдено` [Course not found]

| ID       | Priority | Scenario name               | Request                                                            | Implemented |
| -------- | -------- | --------------------------- | ------------------------------------------------------------------ | ----------- |
| API-1517 | P3       | Upload to an unknown course | `POST`, multipart with the file `material.txt` in the field `file` | yes         |
| API-1518 | P3       | Delete in an unknown course | `DELETE` with an unknown file ID                                   | yes         |

### 7. Deleting a file through the API

**Start:** API · `DELETE /api/courses/:courseId/attachments/:fileId`
**File:** `tests/api/files/delete-file.spec.ts`
**Tags:** `@api`, `@files`

#### 7.1. [API-1519] A deleted file can't be downloaded or deleted again

**Priority:** P2
**Implemented:** yes
**Setup:** a published course with the files `old.txt` and `kept.txt`, and a new student (`studentApi`), enrolled. The admin creates the course and uploads through the API.

**Steps:**

1. Download both files as the student
    - expect: status 200 for both
2. Delete `old.txt` as the admin
    - expect: status 200, body `{"ok":true}`
3. Download `old.txt` as the student, and as the admin
    - expect: status 404, error `Файл не знайдено` [File not found] for both
4. Delete `old.txt` again as the admin
    - expect: status 404, error `Файл не знайдено`
5. Download `kept.txt` as the student
    - expect: status 200 with `material`

#### 7.2. [API-1521] Deleting one of two files with the same name keeps the other

**Priority:** P3
**Implemented:** yes
**Setup:** a published course, and a new student (`studentApi`), enrolled.

**Steps:**

1. As the admin, upload `material.txt` with the content `first`, then `material.txt` with the content `second`
    - expect: status 201 for both, with two different IDs
2. Download both files as the student
    - expect: status 200 for both, with `first` and `second`
3. Delete the first file as the admin
    - expect: status 200
4. Download both files as the student
    - expect: the first one gives status 404, error `Файл не знайдено`
    - expect: the second one gives status 200 with `second`

## Findings

The user decided all open questions on 2026-12-27. The app docs describe them since app commit `b74f2d3` (`lms.md` §Файли курсу, §Довжина полів).

### Confirmed app bugs

- **B9:** a file name with an ASCII apostrophe is lost at download (E2E-1507, `test.fail()`). The app sends `Content-Disposition: attachment; filename*=UTF-8''it's.txt` with the `'` not encoded, which RFC 5987 doesn't allow there, and Chromium then saves the file under its ID, without an extension. Expected (§Файли курсу): the original name. The typographic `’` works.
- **B10:** a name over 180 characters loses its extension (API-1520, `test.fail()`). The app cuts the end of the whole name. Expected (§Довжина полів): the part before the extension is shortened.

When the app fixes one of them, change its `test.fail` to `test` and remove the item from `known-issues.md`.

### Confirmed as intended

- Every published lesson shows the same list `Файли курсу`, and there is no heading without files (E2E-1501).
- After an upload the file field empties, and no `Збережено` appears (E2E-1501 checks the field).
- `.jpeg` and extensions in any letter case are allowed, although the error text names only `JPG` (API-1505).
- Names may repeat, and an upload never replaces a file (API-1521).
- Files are sorted by name, by character code (E2E-1509).
- `/` and `\` in a name become `_` (API-1522).
- Only the extension is checked, not the content, and a file named just `.txt` is accepted. No scenario of its own: API-1501 checks that such content is only ever downloaded.

### Not planned

- A download from an unknown course gives 404 `Курс не знайдено` (observed), but the docs don't state it for downloads.
- `Помилка мережі` during an upload belongs to F-115.
