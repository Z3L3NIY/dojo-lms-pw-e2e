import type { ExerciseData } from "@api";

export const quizExercise = {
    title: "Квіз",
    kind: "QUIZ",
    prompt: "Оберіть Б",
    options: ["Варіант А", "Варіант Б", "Варіант В"],
    answer: 1,
} satisfies ExerciseData;

/** `quizExercise` under another title. */
export const namedQuiz = (title: string) =>
    ({ ...quizExercise, title }) satisfies ExerciseData;

/** `quizExercise` with the options `Так` (right) and `Ні`. */
export const yesNoQuiz = {
    ...quizExercise,
    options: ["Так", "Ні"],
    answer: 0,
} satisfies ExerciseData;

/** `Сума` with one test: a single status line. */
export const sumExercise = {
    title: "Сума",
    kind: "CODE",
    prompt: "Поверніть суму a і b",
    starter: "function solve(a, b) {}",
    tests: [{ input: [2, 3], expected: 5 }],
} satisfies ExerciseData;
