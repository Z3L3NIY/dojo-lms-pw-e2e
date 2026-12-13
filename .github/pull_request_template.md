## 📖 Jira

Link to Jira issue:

## 💬 What or Why

Following changes

## PR review checklist

- [ ] Selectors are not matching multiple elements
- [ ] Changes are passing in all environments
- [ ] Tests use user-facing locators (e.g., `getByRole`, `getByText`) instead of CSS/XPath where possible
- [ ] Test names are descriptive and follow the project conventions
- [ ] Page Object Model is used for reusability and maintenance
- [ ] Tests are independent and can run in parallel
- [ ] Data created during tests is properly cleaned up
- [ ] `npm run check` passes
- [ ] Assertions are specific and use web-first assertions (e.g., `toBeVisible`)
- [ ] Tests have been run locally to ensure no flakiness
