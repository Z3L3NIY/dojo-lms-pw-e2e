import type { ChapterData, ExerciseData } from "@api";
import { sumExercise } from "@data";

/** The chapter of the specs that change one. */
export const filledChapter = {
    title: "Перший розділ",
    notes: "Старий конспект",
    video_url: "https://video.example.test/a.mp4",
    homework: "Старе завдання",
    published: true,
} satisfies ChapterData;

/** A JavaScript exercise created without starter code. */
export const taskWithoutStarter = {
    title: "Задача",
    kind: "CODE",
    prompt: sumExercise.prompt,
    tests: sumExercise.tests,
} satisfies ExerciseData;

/** The starter code that `Нова вправа` offers. */
export const exampleStarter = "function solve(a, b) {\n  return a + b;\n}";
