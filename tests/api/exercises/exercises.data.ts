import type { ExerciseData } from "@api";

export const quizExercise: ExerciseData = {
    title: "Квіз оцінювання",
    kind: "QUIZ",
    prompt: "Оберіть Б",
    options: ["Варіант А", "Варіант Б", "Варіант В"],
    answer: 1,
};

export const codeExercise: ExerciseData = {
    title: "Код",
    kind: "CODE",
    prompt: "Поверніть вхід",
    starter: "function solve(a) {}",
    tests: [{ input: [1], expected: 1 }],
};
