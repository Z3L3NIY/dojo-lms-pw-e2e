/** What tests send. A quiz needs `options` and `answer`, a code exercise `tests`. */
export type ExerciseData = {
    title: string;
    kind: "QUIZ" | "CODE";
    prompt: string;
    options?: string[];
    answer?: number;
    starter?: string;
    tests?: { input: unknown[]; expected: unknown }[];
};

/** What a student sends. The code runs in the browser: the app trusts `passed`. */
export type AttemptData =
    { answer: number } | { code: string; passed: boolean };
