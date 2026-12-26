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
