# Course Catalog Test Plan

## Application Overview

The catalog `/courses` is where anyone, also without an account, sees the published courses: each card has the course's category, title, description and number of published chapters. A form searches by part of the title or description and filters by category; the filters are part of the URL, so a filtered list can be reloaded, shared and reached with Back and Forward. API clients read the same public list with `GET /api/courses` and one course's details with `GET /api/courses/:courseId`. If this fails, visitors can't find a course to enrol in.

Tests of other areas already cover parts of this. A draft course isn't in the catalog or the public list and its category isn't offered (E2E-1101, API-1101 to API-1103); the card counts only published chapters for a guest (E2E-1102); a draft course has no public details (API-1101 to API-1103, API-1106); public course details don't reveal draft chapters, lesson content, exercises or files (API-0601 to API-0604, API-0796, API-0797).

## Test Scenarios

### 1. Course cards in the catalog

**Start:** `/courses` · guest
**File:** `tests/e2e/catalog/course-cards.spec.ts`
**Tags:** `@e2e`, `@catalog`
**Notes:** a catalog card is an `article` in `main` with the course's title in an `h2`. Other tests add courses to the same catalog: find the card by its unique title and never count the cards.

#### 1.1. [E2E-1601] A guest sees a published course's card and opens the course from it

**Priority:** P1
**Implemented:** yes
**Setup:** the admin creates through the API a published course with a unique title, a unique category, a unique one-line plain-text description shorter than 160 characters, and two published chapters.

**Steps:**

1. Open the catalog
    - expect: the level 1 heading is `Курси` [Courses]
    - expect: the course's card shows its category, its title and its description
    - expect: the card has the text `Розділів: 2` [Chapters]
    - expect: the link with the course's title in the card points to `/courses/<courseId>`
2. Click the link `Відкрити →` [Open] on the card
    - expect: the URL is `/courses/<courseId>`
    - expect: the level 1 heading is the course's title

#### 1.2. [E2E-1612] The card shows the description without Markdown marks

**Priority:** P3
**Implemented:** yes
**Possible bug:** B12, the card shows the description as entered
**Setup:** the admin creates through the API a published course with a unique title and the description `## Про курс`, an empty line and `Вивчаємо **Playwright** з нуля. Дивіться [програму курсу](https://example.test/program) перед стартом.`

**Steps:**

1. Open the catalog
    - expect: the course's card has the description `Про курс Вивчаємо Playwright з нуля. Дивіться програму курсу перед стартом.`, with nothing before or after it

#### 1.3. [E2E-1613] The card of a course without a category shows `курс`

**Priority:** P3
**Implemented:** yes
**Possible bug:** B13, the card shows `Навчання` [Learning]
**Setup:** the admin creates through the API a published course with a unique title and an empty category.

**Steps:**

1. Open the catalog
    - expect: the category on the course's card is exactly `курс` [course]

#### 1.4. [E2E-1614] The card shows the first 160 characters of a long description

**Priority:** P3
**Implemented:** yes
**Setup:** the admin creates through the API a published course with a unique title and a plain-text description of more than 160 characters, without Markdown. Characters 160 and 161 are letters of the same word.

**Steps:**

1. Open the catalog
    - expect: the description on the course's card is exactly the first 160 characters

### 2. The admin's catalog

**Start:** `/courses` · seeded admin (`signedInAs`)
**File:** `tests/e2e/catalog/admin-catalog.spec.ts`
**Tags:** `@e2e`, `@catalog`

#### 2.1. [E2E-1602] The admin's card also counts only published chapters

**Priority:** P3
**Implemented:** yes
**Setup:** a published course with a unique title, one published chapter and one draft chapter, created through the API.

**Steps:**

1. Open the catalog
    - expect: the header has the link `Керування курсами` [Course management]
    - expect: the course's card has the text `Розділів: 1`

### 3. Searching and filtering the catalog

**Start:** `/courses` · guest
**File:** `tests/e2e/catalog/search-filters.spec.ts`
**Tags:** `@e2e`, `@catalog`
**Notes:** the form has the searchbox `Пошук` [Search], the combobox `Категорія` [Category] with the first option `Усі категорії` [All categories], the button `Знайти` [Find] and the link `Скинути` [Reset]. `<m>` is a unique string of the test. Courses are created by the admin through the API and are published. "Card A" is the card with course A's title. Other tests' courses are in the list too: check only the test's own cards, except where the query is unique.

#### 3.1. [E2E-1603] Search finds a course by part of its title or description, in any letter case

**Priority:** P1
**Implemented:** yes
**Setup:** course A with the title `Курс <m> Їжачок` and the description `Ґрунтовний опис <m>`; course B with the title `Курс <m> Борсук` and the description `Інший опис <m>`.

**Steps:**

1. Open the catalog
    - expect: cards A and B are visible
2. Type `<m> ЇЖАЧОК` (the marker and the word in upper case) in `Пошук` and click `Знайти`
    - expect: the URL's `q` is the typed text
    - expect: card A is visible, and there is no card B
    - expect: `Пошук` still has the typed text
3. Replace the text with `ҐРУНТОВНИЙ ОПИС <m>` and click `Знайти`
    - expect: card A is visible, and there is no card B

#### 3.2. [E2E-1604] The category filter shows only the courses of exactly that category

**Priority:** P1
**Implemented:** yes
**Setup:** course A with the unique category `<category>`; course B with the category `<category>-2`.

**Steps:**

1. Open the catalog
    - expect: cards A and B are visible
2. Select `<category>` in `Категорія` and click `Знайти`
    - expect: the URL's `category` is `<category>` and its `q` is empty
    - expect: `Категорія` shows `<category>`
    - expect: card A is visible, and there is no card B
3. Select `Усі категорії` and click `Знайти`
    - expect: cards A and B are visible

#### 3.3. [E2E-1605] Search and category together narrow the list

**Priority:** P2
**Implemented:** yes
**Setup:** two unique categories, neither containing `<m>`. Course A: title with `<m>`, first category. Course B: title without `<m>`, first category. Course C: title with `<m>`, second category.

**Steps:**

1. Open the catalog, select the first category and click `Знайти`
    - expect: cards A and B are visible, and there is no card C
2. Type `<m>` in `Пошук` and click `Знайти`
    - expect: `Категорія` still shows the first category
    - expect: card A is visible, and there are no cards B and C
3. Select `Усі категорії` and click `Знайти`
    - expect: cards A and C are visible, and there is no card B

#### 3.4. [E2E-1606] A search without results says that no courses were found

**Priority:** P2
**Implemented:** yes
**Setup:** course A with a unique title.

**Steps:**

1. Open the catalog
    - expect: card A is visible
    - expect: the text `Курсів не знайдено. Спробуйте інший запит.` [No courses found. Try another query] isn't on the page
2. Type `missing-<m>`, which no course contains, in `Пошук` and click `Знайти`
    - expect: the text `Курсів не знайдено. Спробуйте інший запит.` is visible
    - expect: `main` has no `article`
    - expect: `Пошук` has `missing-<m>`

### 4. Filter fields follow the URL

**Start:** `/courses` · guest
**File:** `tests/e2e/catalog/filter-fields.spec.ts`
**Tags:** `@e2e`, `@catalog`
**Notes:** "fields" are the searchbox `Пошук` and the combobox `Категорія`; "empty fields" means an empty `Пошук` and `Усі категорії`. Each test has two published courses, A and B, with unique titles and unique categories, created through the API. "Card A" is the card with course A's title.

#### 4.1. [E2E-1607] Back and Forward show the URL's filters in the fields

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open the catalog
    - expect: the fields are empty
2. Type A's title, select A's category and click `Знайти`
    - expect: card A is visible, and there is no card B
3. Type B's title, select B's category and click `Знайти`
    - expect: card B is visible, and there is no card A
4. Type `not submitted` in `Пошук`, select A's category, and go back in the browser
    - expect: the fields have A's title and A's category
    - expect: card A is visible
5. Type `not submitted` in `Пошук` and go back again
    - expect: the URL is `/courses`, and the fields are empty
    - expect: cards A and B are visible
6. Go forward in the browser
    - expect: the fields have A's title and A's category
7. Go forward again
    - expect: the fields have B's title and B's category
    - expect: card B is visible, and there is no card A

#### 4.2. [E2E-1608] `Скинути` clears the applied search and category, and Back restores them

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Open `/courses?q=<A's title>&category=<A's category>` (both values URL-encoded)
    - expect: the fields have A's title and A's category
    - expect: card A is visible, and there is no card B
2. Click `Скинути`
    - expect: the URL is `/courses`, and the fields are empty
    - expect: cards A and B are visible
3. Go back in the browser
    - expect: the fields have A's title and A's category
    - expect: card A is visible, and there is no card B

#### 4.3. [E2E-1609] With repeated parameters the fields and the list use the first value

**Priority:** P2
**Implemented:** yes
**Setup:** instead of the group's courses: A with a unique category and the unique description `<m1>`, B with another unique category and the unique description `<m2>`.

**Steps:**

1. Open `/courses?q=<m1>&q=<m2>&category=<A's category>&category=<B's category>`
    - expect: the level 1 heading is `Курси`
    - expect: the fields have `<m1>` and A's category
    - expect: card A is visible, and there is no card B
2. Click `Знайти`
    - expect: the URL has exactly one `q`, `<m1>`, and one `category`, A's category

#### 4.4. [E2E-1610] `Скинути` also clears values that weren't submitted

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Open the catalog
    - expect: the fields are empty
2. Type `not submitted` in `Пошук` and select A's category
    - expect: the fields have these values, and the URL is `/courses`
3. Click `Скинути`
    - expect: the fields are empty
    - expect: the URL is `/courses`

#### 4.5. [E2E-1611] A category that is no longer offered stays selected

**Priority:** P3
**Implemented:** yes
**Possible bug:** B11, `Категорія` shows `Усі категорії` instead of the URL's category

**Steps:**

1. Open the catalog, select A's category and click `Знайти`
    - expect: card A is visible
2. Select B's category and click `Знайти`
    - expect: card B is visible, and there is no card A
3. The admin unpublishes course A through the API. Go back in the browser
    - expect: the URL's `category` is A's category
    - expect: the text `Курсів не знайдено. Спробуйте інший запит.` is visible
    - expect: `Категорія` shows A's category
4. Click `Знайти`
    - expect: the URL's `category` is still A's category
    - expect: `Категорія` still shows A's category, and the text `Курсів не знайдено. Спробуйте інший запит.` is visible

### 5. Public course list and details

**Start:** API · `GET /api/courses`, `GET /api/courses/:courseId`
**File:** `tests/api/catalog/public-courses.spec.ts`
**Tags:** `@api`, `@catalog`
**Notes:** the sender is a guest, unless the scenario says otherwise. In responses `published` is the number `0` or `1`, not a boolean. The list also has other tests' courses.

#### 5.1. [API-1601] A guest reads a published course in the public list

**Priority:** P1
**Implemented:** yes
**Setup:** a published course with a unique title, description and category, one published chapter and one draft chapter, created by the admin through the API.

**Steps:**

1. Send `GET /api/courses`
    - expect: status 200
    - expect: the array has an item with the course's `id`, `title`, `description`, `category`, `published: 1` and `chapter_count: 1`

#### 5.2. [API-1602] A guest reads a published course's details and chapter titles

**Priority:** P1
**Implemented:** yes
**Setup:** a published course with a unique title, description and category, and the published chapters `Перший` and `Другий`, created in this order.

**Steps:**

1. Send `GET /api/courses/<courseId>`
    - expect: status 200
    - expect: `course` has the course's `id`, `title`, `description`, `category` and `published: 1`
    - expect: `chapters` is exactly the two chapters in this order, each with its `id` and `title`

#### 5.3. [API-1603] An unknown course has no public details

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Send `GET /api/courses/<a new random UUID>`
    - expect: status 404, error `Курс не знайдено` [Course not found]

#### 5.4. `enrolled` shows access to the lessons (data-driven)

**Setup:** a published course, created by the admin through the API. The admin isn't enrolled in it.

**Steps:**

1. Send `GET /api/courses/<courseId>` as the sender from the table
    - expect: status 200, `enrolled` has the value from the table

| ID       | Priority | Scenario name                                        | Sender                              | `enrolled` | Implemented |
| -------- | -------- | ---------------------------------------------------- | ----------------------------------- | ---------- | ----------- |
| API-1616 | P2       | A guest has no access to the lessons                 | guest                               | `false`    | yes         |
| API-1617 | P2       | An enrolled student has access to the lessons        | new student, enrolled in the course | `true`     | yes         |
| API-1618 | P2       | An admin has access to the lessons without enrolment | seeded admin                        | `true`     | yes         |

### 6. Course search in the API

**Start:** API · `GET /api/courses?q=…`
**File:** `tests/api/catalog/course-search.spec.ts`
**Tags:** `@api`, `@catalog`
**Notes:** the sender is a guest. `<m>` is a unique string of the test, and `<M>` is the same string in upper case; it has no `%` or `_`. Courses are published and created by the admin through the API. Check only the IDs of the test's own courses in the list.

#### 6.1. Search matches the text as it is, in any letter case (data-driven)

**Setup:** courses A and B with the titles and descriptions from the table. Where the table has no description, any description that doesn't contain the query.

**Steps:**

1. Send `GET /api/courses?q=<query>` with the query from the table
    - expect: status 200
    - expect: the list has course A's ID and not course B's ID

| ID       | Priority | Scenario name                                     | Title of A          | Description of A      | Title of B          | Description of B | Query                 | Implemented |
| -------- | -------- | ------------------------------------------------- | ------------------- | --------------------- | ------------------- | ---------------- | --------------------- | ----------- |
| API-1604 | P1       | Part of a Cyrillic title is found in another case | `Курс <m> Їжачок`   |                       | `Курс <m> Борсук`   |                  | `<M> ЇЖАЧОК`          | yes         |
| API-1605 | P1       | Part of a description is found in another case    | `A <m>`             | `Ґрунтовний опис <m>` | `B <m>`             | `Інший опис <m>` | `ҐРУНТОВНИЙ ОПИС <M>` | yes         |
| API-1606 | P2       | Latin letters are found in another case           | `<m> Playwright`    |                       | `<m> Cypress`       |                  | `<M> pLAYWRIGHT`      | yes         |
| API-1607 | P2       | A percent sign is a normal character              | `<m> 100% практики` |                       | `<m> 1000 практики` |                  | `%`                   | yes         |
| API-1608 | P2       | An underscore is a normal character               | `<m> snake_case`    |                       | `<m> snakeXcase`    |                  | `_`                   | yes         |

#### 6.2. [API-1615] Spaces around the search text are ignored

**Priority:** P2
**Implemented:** yes
**Possible bug:** B14, the app searches for the spaces too
**Setup:** course A with the title `Основи <m>`, course B with a title without `<m>`. Neither description contains `<m>`.

**Steps:**

1. Send `GET /api/courses?q=<query>`, where the query is `<m>` with one space before and one after it
    - expect: status 200
    - expect: the list has course A's ID and not course B's ID

#### 6.3. [API-1609] A search without matches returns an empty list

**Priority:** P3
**Implemented:** yes

**Steps:**

1. Send `GET /api/courses?q=missing-<m>`, which no course contains
    - expect: status 200, the body is `[]`

#### 6.4. [API-1610] The public list has no category filter

**Priority:** P3
**Implemented:** yes
**Setup:** courses A and B with two different unique categories.

**Steps:**

1. Send `GET /api/courses?category=<A's category>`
    - expect: status 200
    - expect: the list has the IDs of both A and B

#### 6.5. [API-1619] A search with only spaces returns all courses

**Priority:** P3
**Implemented:** yes
**Possible bug:** B14, the app searches for the spaces
**Setup:** courses A and B. No title or description has three spaces in a row.

**Steps:**

1. Send `GET /api/courses?q=<query>`, where the query is three spaces
    - expect: status 200
    - expect: the list has the IDs of both A and B

### 7. Repeated catalog parameters

**Start:** API · `GET /courses` (the page's HTML document) and `GET /api/courses`
**File:** `tests/api/catalog/repeated-parameters.spec.ts`
**Tags:** `@api`, `@catalog`
**Notes:** the sender is a guest. Each test has the published courses A and B: A with the unique title `<titleA>`, the unique category `<catA>` and the description `<m1>`; B with `<titleB>`, `<catB>` and `<m2>`. The titles contain neither `<m1>` nor `<m2>`. Whether the page lists a course is checked by its title in the response body; categories and the query appear in the body in any case. Send the parameters in the order shown, with repeated names.

#### 7.1. The page opens and uses the first value of a repeated parameter (data-driven)

**Steps:**

1. Request `GET /courses?<query>` with the query from the table
    - expect: status 200
    - expect: the body has the titles in "Listed" and none of the titles in "Not listed"

| ID       | Priority | Scenario name                                | Query                             | Listed                 | Not listed | Implemented |
| -------- | -------- | -------------------------------------------- | --------------------------------- | ---------------------- | ---------- | ----------- |
| API-1611 | P2       | A repeated category counts only once         | `category=<catA>&category=<catB>` | `<titleA>`             | `<titleB>` | yes         |
| API-1612 | P2       | A repeated search text counts only once      | `q=<m1>&q=<m2>`                   | `<titleA>`             | `<titleB>` | yes         |
| API-1613 | P3       | An empty first category means all categories | `category=&category=<catB>`       | `<titleA>`, `<titleB>` | none       | yes         |

#### 7.2. [API-1614] The public list uses the first value of a repeated `q`

**Priority:** P2
**Implemented:** yes

**Steps:**

1. Send `GET /api/courses?q=<m1>&q=<m2>`
    - expect: status 200
    - expect: the list has course A's ID and not course B's ID

## Findings

The user decided all open questions on 2026-12-27. The app docs describe them since app commit `af13654` (`lms.md` §Фільтри каталогу, §Картка курсу в каталозі, §Сторінка курсу, §HTTP API).

### Confirmed app bugs

- **B11** (was quirk Q12): a category that is no longer offered isn't shown in the filter (E2E-1611, `test.fail()`). The app: `Категорія` shows `Усі категорії`, and `Знайти` drops the filter. Expected (§Фільтри каталогу): the URL's category stays selected, and `Знайти` keeps it. Back shows the bug only when the browser loads the page again, as after another `Знайти`. Back after `Скинути` shows the app's cached page, without the bug.
- **B12:** the card shows Markdown marks (E2E-1612, `test.fail()`). Expected (§Картка курсу в каталозі): the first 160 characters of the plain text; only a link's text is left.
- **B13:** the card of a course without a category shows `Навчання` (E2E-1613, `test.fail()`). Expected (§Картка курсу в каталозі): `курс`. The course page shows `// курс`, as documented.
- **B14:** spaces around the search text count (API-1615 and API-1619, `test.fail()`). Expected (§Фільтри каталогу): they are ignored, and a `q` of only spaces works like an empty one.

When the app fixes one of them, change its `test.fail` to `test` and remove the item from `known-issues.md`.

### Confirmed as intended

- The card has the category, title, description, `Розділів: N` and `Відкрити →`; the title and `Відкрити →` both open the course page (E2E-1601).
- The public list has `chapter_count`, which counts only published chapters (API-1601).
- `enrolled` in the details means access to the lessons, not enrolment: it is always `true` for admins (API-1616 to API-1618). API-0602 checks `false` for a student who isn't enrolled.

### Not planned

- `created_at` in both responses is documented, but not tested.
- The text `// курс` on the course page of a course without a category: documented, but outside this feature.
