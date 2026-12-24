---
name: playwright-refactoring
description: Move, rename, split or migrate existing code in this Playwright repo without changing what the tests check. Use when working on the "Current state" checklist in AGENTS.md, when a file, folder, class, method or fixture is moved or renamed, when a spec file is split into plan groups, when test data moves to tests/data/, when locators move from a page into a component, or when the user asks to refactor, reorganize or clean up existing tests. Not for writing new tests.
---

# Refactoring

`AGENTS.md` says where code belongs, and the other skills show how it looks. This skill says how to get existing
code there without losing tests or checks.

## Rules

- **The tests check the same things afterwards.** Keep every assertion, data row and `describe` loop. Change one only if
  a rule in `AGENTS.md` or a skill requires it (`exact: true`, messages moved to data), and name it in your reply.
- **One step at a time**, and all checks pass after each one. Don't mix a move with new tests or a bug fix.
- **A rename includes all its callers**: specs, fixtures, barrels, aliases, npm scripts, CI, README, `AGENTS.md` and
  `.claude/`. Leave no aliases or re-exports for old names.
- **A changed pattern includes its template**: if you replace or delete a base class, fixture or helper, update the
  skill's rules and example in the same step.
- Move files with `git mv`, then edit them, so that the history survives.
- Keep the user's uncommitted changes. Commit only when asked; suggest one commit per step.
- If a test starts failing, find out what the move changed. Don't adjust the assertion.
- Found a bug or a duplicate outside the step? Report it, don't fix it.

## Workflow

1. **Baseline.** Look at `git status`, then run `npm run check` and all tests. Note what already fails. Save the list of
   tests outside the repo:

    ```bash
    npx playwright test --list --project=chromium \
        | sed -nE '/\.spec\.ts:/{s/.* › //; s/^\[(E2E|API)-[0-9]{4}\] //; p}' | sort > <temp folder>/before.txt
    ```

    It holds titles only, without paths, groups and IDs, so it stays comparable after a split.

2. **Map.** Search for every use of what you're moving. Write down old path or name → new path or name. Show the map to
   the user first if it differs from `AGENTS.md` or the checklist.
3. **Move**, and update all callers.
4. **Check:**
    - `npm run check`.
    - Save the list again as `after.txt` and `diff` the two. Explain every difference: only titles you reworded on
      purpose may differ.
    - Search for the old names and paths. Nothing may be left.
    - Go through the removed `expect` lines in `git diff`: each needs its counterpart.
    - Run the affected specs; after changes to base classes, fixtures, config or env, run all tests.
5. **Report** the moves, the intended differences, and the real results of the checks. Delete the finished item
   from the checklist in `AGENTS.md`.

## What the type check doesn't catch

- **A method that keeps its name but changes its meaning.** The old `signUpPage.signUp` only submits; the new one must
  succeed and returns the ID. Tests of rejected input need `attemptSignUp`. Check every caller by hand.
- **Leftover `.js` import endings**: they still work with `moduleResolution: "bundler"`. Search for them.
- **A page object without its fixture** in `pages.ts`: the test fails only when it runs.
- **Fixture scope, options and teardown order.** Compare them with the old code when you split a fixture file.
- **Upper and lower case in file names**: Windows ignores it, CI runs on Linux.

## Splitting a spec file

1. One file per group: tests with the same start route and sign-in state. Name the `describe` after the group.
2. Give each test the next free ID in its area's block, in the order of the old file; data rows carry their own
   `testId`. Search the repo for used IDs first.
3. Add tags and `test.step`. Data used by several of the new files stays in the area's one `<area>.data.ts`.
4. Delete the old file once its last test has moved.
