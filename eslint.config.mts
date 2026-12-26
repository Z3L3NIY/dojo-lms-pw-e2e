import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import playwright from "eslint-plugin-playwright";
import prettier from "eslint-plugin-prettier";
import prettierConfig from "eslint-config-prettier";

export default [
    js.configs.recommended,
    ...tseslint.configs.recommended,
    prettierConfig,
    {
        ignores: [
            "node_modules/**",
            "playwright-report/**",
            "test-results/**",
            "dist/**",
            ".git/**",
        ],
    },
    {
        files: ["**/*.{ts,mts,cts}"],
        plugins: {
            prettier,
        },
        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            globals: {
                ...globals.node,
                ...globals.browser,
            },
            parserOptions: {
                project: "./tsconfig.json",
            },
        },
        rules: {
            "prettier/prettier": "warn",
            "@typescript-eslint/no-unused-vars": [
                "warn",
                { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
            ],
            "@typescript-eslint/no-explicit-any": "warn",
            "@typescript-eslint/no-floating-promises": "error",
            "@typescript-eslint/explicit-function-return-type": "off",
            "@typescript-eslint/no-non-null-assertion": "warn",
        },
    },
    {
        ...playwright.configs["flat/recommended"],
        // All test code, including page objects, fixtures and helpers
        files: ["**/*.ts"],
        rules: {
            ...playwright.configs["flat/recommended"].rules,
            "no-console": "error",
            "playwright/expect-expect": "warn",
            "playwright/no-conditional-in-test": "warn",
            "playwright/no-focused-test": "error",
            "playwright/no-skipped-test": "warn",
            "playwright/valid-expect": "error",
            "playwright/no-page-pause": "error",
            "playwright/no-wait-for-timeout": "error",
            "playwright/no-useless-await": "warn",
            "playwright/prefer-web-first-assertions": "warn",
            "playwright/no-networkidle": "error",
            "playwright/no-force-option": "error",
        },
    },
    {
        files: ["**/*.spec.ts"],
        rules: {
            "playwright/require-tags": "error",
            "playwright/no-conditional-in-test": "error",
            "no-restricted-imports": [
                "error",
                {
                    paths: [
                        {
                            name: "@playwright/test",
                            importNames: ["default", "test", "expect"],
                            message: "Import test and expect from @fixtures.",
                        },
                    ],
                },
            ],
            "no-restricted-syntax": [
                "error",
                {
                    selector: "NewExpression[callee.name=/Page$/]",
                    message:
                        "Use the page object's fixture (tests/fixtures/pages.ts).",
                },
                {
                    selector: "NewExpression[callee.name=/Controller$/]",
                    message:
                        "Use the controller's fixture (tests/fixtures/api.ts).",
                },
                {
                    // page.reload(), tab.page.reload(); expect(page) is fine
                    selector:
                        ":matches(MemberExpression[object.name='page'], MemberExpression[object.property.name='page'])",
                    message:
                        "Use a page object's action or a fixture. Only expect(page) is allowed in specs.",
                },
            ],
        },
    },
];
