/** The text of the exercise form's fields, as the admin types it. */
export type ExerciseFields = {
    title: string;
    type: "Тест" | "JavaScript";
    prompt: string;
    /** JSON. */
    options: string;
    answer: string;
    starter: string;
    /** JSON. */
    tests: string;
};
