import type { ExerciseData, ReviewData } from "@api";

export const chapterTitle = "Перший розділ";
export const homeworkTask = "Домашнє завдання";
export const firstAnswer = "Перша відповідь";
export const secondAnswer = "Друга відповідь";

/** The admin's review that returns the homework. */
export const revisionReview: ReviewData = {
    status: "REVISION",
    feedback: "Доповни відповідь",
};

/** A quiz whose first option is the right one. */
export const quizExercise: ExerciseData = {
    title: "Квіз",
    kind: "QUIZ",
    prompt: "Оберіть А",
    options: ["А", "Б"],
    answer: 0,
};

export const codeExercise: ExerciseData = {
    title: "Код",
    kind: "CODE",
    prompt: "Поверніть вхід",
    starter: "function solve(a) {}",
    tests: [{ input: [1], expected: 1 }],
};
