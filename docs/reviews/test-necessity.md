# Test necessity review

Reviewed on 2026-12-24: all 33 tests in `tests/`, on commit `3c9b50c`, against app commit `24c7785`. Nothing except this
report was changed.

**Status:** all verdicts were accepted and carried out on 2026-12-24. The password minimum, the first gap, is now covered
by API-0103. The text below describes the tests as they were before that. The "Decision" column names the new API tests.

## Summary

| Verdict     | Tests | IDs                                                                     |
| ----------- | ----- | ----------------------------------------------------------------------- |
| KEEP        | 24    | E2E-0101, 0102, 0104–0111, 0114, 0201–0204, 0206, 0208–0213, 0301, 0401 |
| MERGE       | 2     | E2E-0103 into E2E-0104, E2E-0402 into E2E-0401                          |
| MOVE TO API | 5     | E2E-0112, 0113, 0205, 0207, 0215                                        |
| DELETE      | 2     | E2E-0214, E2E-0302                                                      |

The three most important findings:

1. **The server's password minimum is untested.** E2E-0107 and E2E-0211 stop in the browser, so the server never gets a
   short password. If the server stopped checking the length, all 33 tests would still pass. No verdict here fixes this:
   it's the first item in [Gaps](#gaps).
2. **Five tests check server rules through the browser.** The form shows any error the server returns in the same way, so
   one rejection per form is enough in the UI: E2E-0114 for sign-up and E2E-0206 for sign-in. The other rules belong in
   API tests.
3. **Four tests have no realistic bug of their own**: E2E-0103, 0214, 0302 and 0402. Other tests already fail for the
   same bugs.

Run time hardly matters: all 33 tests passed in 7.8 s with 2 workers, and most take 0.2–0.6 s. The verdicts are about
duplicates and the right level, not speed.

**Before removing any test:** agents pick "the next free ID" by looking at `tests/` and `specs/`. E2E-0215, 0302 and 0402
are the last IDs of their areas, so they would be given out again. Record the retired IDs first, for example in
`AGENTS.md`.

## How it was checked

- Steps and assertions were compared in the code, together with the fixtures and page objects.
- "Which bug would fail it" comes from reading the app's source. No bugs were put into the app to prove it.
- For the tests to move or delete, requests to the running app returned the expected statuses and messages.

Where rules are documented:

- **lms**: `docs/documentation/lms.md` in the app repo
- **capstone N**: item N in the app's `docs/testing/capstone.md`
- **skill**: only in the `dojo-lms-business-context` skill, which records observed behaviour. The app's docs don't state
  the rule.

## Verdicts

| ID       | Title                                                    | Rule checked                                                                          | Verdict             | Reason                                                                                                                              | Solution                                                  | Confidence | Decision               |
| -------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ---------- | ---------------------- |
| E2E-0101 | Sign Up page opens by header link                        | A guest can reach sign-up from the header (skill)                                     | KEEP                | Only test that clicks this link                                                                                                     | —                                                         | High       | Accepted               |
| E2E-0102 | Sign Up page opens by Sign In page link                  | A guest without an account can go from sign-in to sign-up (skill)                     | KEEP                | Only test of this link                                                                                                              | —                                                         | High       | Accepted               |
| E2E-0103 | Sign-up with valid name, email and password              | Sign-up works and signs the student in (lms, capstone 1)                              | MERGE into E2E-0104 | Same flow as 0104. Its extra header and greeting checks are also in 0204                                                            | Move its header and greeting steps to 0104                | Medium     | Accepted, done         |
| E2E-0104 | Sign-up with minimal lengths name (2) and password (8)   | The shortest allowed values are accepted (skill)                                      | KEEP                | Only test that fails if a minimum becomes too strict, in the browser or on the server                                               | Takes over the checks of 0103                             | High       | Accepted               |
| E2E-0105 | Signed-in user is redirected from Sign Up to Dashboard   | A signed-in user doesn't see the sign-up form (skill)                                 | KEEP                | Each page has its own redirect; 0208 covers only sign-in                                                                            | —                                                         | High       | Accepted               |
| E2E-0106 | Email without @ is blocked                               | Browser validation of the sign-up email (skill)                                       | KEEP                | Fails if the field loses its email type                                                                                             | Note: also check that no request was sent                 | Medium     | Accepted               |
| E2E-0107 | Password under 8 characters is blocked                   | Browser validation of the sign-up password (skill; capstone 1 names a short password) | KEEP                | Fails if the field loses its minimum length. Doesn't test the server's rule                                                         | Note: also check that no request was sent                 | High       | Accepted               |
| E2E-0108 | 1-character name is blocked                              | Browser validation of the name's length (skill)                                       | KEEP                | Fails if the field loses its minimum length                                                                                         | Note: also check that no request was sent                 | Medium     | Accepted               |
| E2E-0109 | Empty name is blocked                                    | The name is required in the browser (skill)                                           | KEEP                | Not covered by 0108: an empty field is caught by `required`, not by the minimum length                                              | Note: also check that no request was sent                 | Medium     | Accepted               |
| E2E-0110 | Empty email is blocked                                   | The sign-up email is required in the browser (skill)                                  | KEEP                | Not covered by 0106: an empty email passes the email type check                                                                     | Note: also check that no request was sent                 | Medium     | Accepted               |
| E2E-0111 | Empty password is blocked                                | The sign-up password is required in the browser (skill)                               | KEEP                | Not covered by 0107, for the same reason as 0109                                                                                    | Note: also check that no request was sent                 | Medium     | Accepted               |
| E2E-0112 | Email a@b is rejected by the server                      | The server rejects an invalid email with 400 (lms, capstone 1)                        | MOVE TO API         | Server rule. 0114 already shows that the sign-up form displays server errors                                                        | API test of sign-up: 400 and the message                  | High       | Accepted, now API-0101 |
| E2E-0113 | Name of only spaces is rejected by the server            | The server trims the name before checking its length (skill; 400 in lms)              | MOVE TO API         | Server rule, displayed the same way as 0114                                                                                         | API test of sign-up: 400 and the message                  | High       | Accepted, now API-0102 |
| E2E-0114 | User with duplicate email can not be signed up           | One account per email (lms: 409, capstone 1)                                          | KEEP                | Only test of this rule, and the one UI test that sign-up shows server errors                                                        | Keep in the UI if 0112 and 0113 move                      | High       | Accepted               |
| E2E-0201 | Sign-In page opens by link in header                     | A guest can reach sign-in from the header (skill)                                     | KEEP                | Only test that clicks this link                                                                                                     | —                                                         | High       | Accepted               |
| E2E-0202 | Sign-In page opens by Sign Up page link                  | A guest with an account can go from sign-up to sign-in (skill)                        | KEEP                | Only test of this link                                                                                                              | —                                                         | High       | Accepted               |
| E2E-0203 | Sign in with valid Admin credentials                     | The admin can sign in and gets the course management link (capstone 2; link: skill)   | KEEP                | Only test that fails if the admin loses the link `Керування курсами`                                                                | —                                                         | High       | Accepted               |
| E2E-0204 | Pre-registered user can sign in                          | A student can sign in later with their account (lms, capstone 2)                      | KEEP                | Main student flow. Once 0205 moves, the only UI test that fails if sign-in breaks just for students, such as a wrong landing page   | If 0205 stays in the UI, merge the two instead            | Medium     | Accepted               |
| E2E-0205 | User can sign in with uppercase email                    | Letter case in the email doesn't matter (skill)                                       | MOVE TO API         | The server ignores the case; the form sends what was typed. The rest repeats 0204                                                   | API test of sign-in: 200 and the same user                | High       | Accepted, now API-0201 |
| E2E-0206 | Sign-in with wrong password is rejected                  | A wrong password is rejected (capstone 2)                                             | KEEP                | Only test of the password check, and the one UI test that sign-in shows server errors                                               | Keep in the UI if 0207 and 0215 move                      | High       | Accepted               |
| E2E-0207 | Sign-in with unregistered email is rejected              | An unknown email gives the same error as a wrong password (skill)                     | MOVE TO API         | Own server rule, but the user sees exactly what 0206 shows                                                                          | API test of sign-in: 401 and the same message             | High       | Accepted, now API-0202 |
| E2E-0208 | Signed-in user is redirected from Sign In to Dashboard   | A signed-in user doesn't see the sign-in form (skill)                                 | KEEP                | Each page has its own redirect; 0105 covers only sign-up                                                                            | —                                                         | High       | Accepted               |
| E2E-0209 | Guest is redirected from Dashboard to Sign In            | The dashboard is closed to guests (capstone 2)                                        | KEEP                | Direct and cheapest check of the rule (0.1 s). 0302 repeats it after a sign-out                                                     | Keep if 0302 is deleted                                   | High       | Accepted               |
| E2E-0210 | Email without @ is blocked                               | Browser validation of the sign-in email (skill)                                       | KEEP                | The form has its own fields, so 0106 doesn't cover it                                                                               | Note: also check that no request was sent                 | Medium     | Accepted               |
| E2E-0211 | Password under 8 characters is blocked                   | Browser validation of the sign-in password (skill)                                    | KEEP                | Own field, but low value: without it the user still gets a server error. Unsure until someone says whether sign-in needs this check | Note: also check that no request was sent                 | Low        | Accepted               |
| E2E-0212 | Empty email is blocked                                   | The sign-in email is required in the browser (skill)                                  | KEEP                | Own field, not covered by 0110 or 0210                                                                                              | Note: also check that no request was sent                 | Medium     | Accepted               |
| E2E-0213 | Empty password is blocked                                | The sign-in password is required in the browser (skill)                               | KEEP                | Own field, not covered by 0111 or 0211                                                                                              | Note: also check that no request was sent                 | Medium     | Accepted               |
| E2E-0214 | Email a@b is rejected by the server                      | The server rejects an invalid email at sign-in with 400 (lms)                         | DELETE              | Same email rule as 0112. If only sign-in lost it, `a@b` would still be rejected, as an unknown email                                | Keep the rule in the API test that replaces 0112          | Medium     | Accepted, done         |
| E2E-0215 | Sign-in is blocked after 20 attempts with the same email | Too many attempts give 429 (lms; the number 20: skill)                                | MOVE TO API         | Server rule, and 20 of its 21 attempts already use the API. Slowest test (1.5 s)                                                    | API test of sign-in: twenty 401, then 429 and the message | High       | Accepted, now API-0203 |
| E2E-0301 | User can sign out                                        | Sign-out ends the session (lms, capstone 2)                                           | KEEP                | Only test that fails if sign-out doesn't work                                                                                       | —                                                         | High       | Accepted               |
| E2E-0302 | Signed-out user is redirected from Dashboard to Sign In  | The dashboard is closed after sign-out (capstone 2)                                   | DELETE              | 0301 shows that the user became a guest, 0209 that guests can't open the dashboard                                                  | None needed                                               | High       | Accepted, done         |
| E2E-0401 | Session survives reload                                  | The session survives a reload (capstone 2)                                            | KEEP                | Documented rule. Fails if a session works for only one page load                                                                    | Takes over the new-tab step of 0402                       | High       | Accepted               |
| E2E-0402 | Session survives opening new tab                         | The session works in a second tab (skill: the session is a cookie)                    | MERGE into E2E-0401 | Same setup and checks; both load the dashboard a second time with the same cookie                                                   | Add its new-tab step to 0401                              | Medium     | Accepted, done         |

## Details

### E2E-0103: MERGE into E2E-0104

- **Compared:** both sign up through the form and check `/dashboard` and the name in the header. Only the input differs.
  E2E-0103 also checks the header links and the greeting.
- **Why not unique:** E2E-0204 has the same link and greeting checks, for a student created by the sign-up API.
- **Coverage lost:** sign-up through the form with longer values. The API sign-up behind `registeredStudent` still uses
  them.
- **Solution:** move the header and greeting steps to E2E-0104, and give it a title that covers both.
- **What would settle it:** if you want a failure to show at once whether sign-up or only its limits broke, keep both.
  The cost is 0.4 s.

### E2E-0112 and E2E-0113: MOVE TO API

- **Compared:** same steps as E2E-0114 with other input: submit, read the error, still a guest on `/sign-up`.
- **Coverage lost:** none, if E2E-0114 stays in the UI.
- **Solution:** two API tests of `POST /api/auth/sign-up` that check status 400 and the message. The existing
  `guestApi.users.signUpRequest` is enough. Observed: `Вкажіть коректний email` and `Вкажіть ім’я`.

### E2E-0205: MOVE TO API

- **Compared:** E2E-0204 has the same steps and checks more. The only difference is the email in upper case.
- **Coverage lost:** none. E2E-0204 keeps student sign-in in the UI.
- **Solution:** an API test that signs in `registeredStudent` with the email in upper case and checks 200 and the user's
  ID.

### E2E-0207: MOVE TO API

- **Compared:** same assertions as E2E-0206, including the message. Only the credentials differ.
- **Why it's still needed:** it alone fails if an unknown email gets a different answer, which would tell strangers who
  is registered.
- **Coverage lost:** none, if E2E-0206 stays in the UI.
- **Solution:** an API test that checks 401 and the same message as for a wrong password.

### E2E-0214: DELETE

- **Compared:** same input, message and checks as E2E-0112, on the sign-in form. In the app's source, sign-up and sign-in
  share one email rule.
- **Coverage lost:** the 400 answer of sign-in for an invalid email. The email rule stays covered by the API test that
  replaces E2E-0112, and errors on the sign-in form by E2E-0206.
- **What would settle it:** if you want the documented 400 checked for every endpoint, move it to the API instead.

### E2E-0215: MOVE TO API

- **Compared:** the form is used only for the 21st attempt. It shows another server message in the same place as
  E2E-0206.
- **Coverage lost:** none, if E2E-0206 stays in the UI.
- **Solution:** send the 21st attempt with `guestApi.users.signInRequest` too, and check 429 and the message. The time
  drops only a little: the 21 requests alone take about 1.1 s.

### E2E-0302: DELETE

- **Compared:** the first two steps repeat E2E-0301, the last one repeats E2E-0209.
- **Why not unique:** after sign-out the browser has no session cookie, so for the server it's the same guest as in
  E2E-0209. If the session survived, `/sign-in` would redirect to `/dashboard` and E2E-0301 would fail.
- **Coverage lost:** none. It doesn't check that the old session is revoked on the server either: see [Gaps](#gaps).
- **Alternative:** if you want the whole path in one test, add its last step to E2E-0301.

### E2E-0402: MERGE into E2E-0401

- **Compared:** same student, start and assertions. One reloads the page, the other opens it in a new tab.
- **Its only own bug:** sign-in data kept per tab. That isn't realistic while the session is an HttpOnly cookie.
- **Coverage lost:** none, if the new-tab step moves to E2E-0401.
- **What would settle it:** if a second tab is a requirement of its own for you, keep both. The cost is 0.6 s.

## Gaps

- **Closed by API-0103.** The server's password minimum: a 7-character password sent straight to the sign-up API. The app rejects it today (400).
- Sign-out revokes the session on the server (lms): an old cookie must stop working. It does today.
- A duplicate email in another letter case. The app rejects it today (409).
- The session lasts 7 days (skill): tests only cover a session that was just created.
- The browser's Back button after sign-out must not show the dashboard (skill).
- The app's docs don't state several tested rules: minimum name and password length at sign-up, ignored letter case at
  sign-in, the limit of 20 attempts, and the redirects for signed-in users. If such a test fails, the docs can't say
  whether the app or the test is wrong.
