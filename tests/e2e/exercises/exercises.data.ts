import type { ExerciseData } from "@api";

export const quizExercise: ExerciseData = {
    title: "Квіз",
    kind: "QUIZ",
    prompt: "Оберіть Б",
    options: ["Варіант А", "Варіант Б", "Варіант В"],
    answer: 1,
};

/** `Сума` with one test: a single status line. */
export const sumExercise: ExerciseData = {
    title: "Сума",
    kind: "CODE",
    prompt: "Поверніть суму a і b",
    starter: "function solve(a, b) {}",
    tests: [{ input: [2, 3], expected: 5 }],
};

/** `Сума` with three tests. */
export const fullSumExercise: ExerciseData = {
    ...sumExercise,
    tests: [
        { input: [2, 3], expected: 5 },
        { input: [0, 0], expected: 0 },
        { input: [-1, 1], expected: 0 },
    ],
};

export const comparisonExercise: ExerciseData = {
    title: "Порівняння",
    kind: "CODE",
    prompt: "Поверніть об’єкт",
    starter: "function solve() {}",
    tests: [{ input: [], expected: { a: 1, b: [1, 2] } }],
};

export const sandboxExercise: ExerciseData = {
    title: "Пісочниця",
    kind: "CODE",
    prompt: "Перевірте доступ",
    tests: [{ input: [], expected: null }],
};

/**
 * A student's answer that reports what it could reach. The URLs must be absolute:
 * relative ones fail in the sandbox for another reason.
 */
export function sandboxProbeCode(baseUrl: string): string {
    const { origin } = new URL(baseUrl);

    return `async function solve() {
    const violations = [];
    addEventListener("securitypolicyviolation", (e) =>
        violations.push(e.effectiveDirective),
    );
    const url = "${origin}/api/health";
    const report = {};
    try {
        const r = await fetch(url, { mode: "no-cors" });
        report.fetch = "reached " + r.type;
    } catch (e) {
        report.fetch = "blocked " + e.name;
    }
    try {
        await fetch("${origin}/api/auth/sign-out", {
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
        const s = new WebSocket("${origin}".replace("http", "ws"));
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
}`;
}
