import type { AttemptData, ReviewData } from "@api";
import { workAnswer } from "@data";
import { test as apiTest, type Api } from "./api";
import type { CreatedChapter, Lesson } from "./lessons";

/** What the student does in a chapter and, for homework, how the admin reviews it. Left out: not done. */
export type ChapterWork = {
    read?: boolean;
    /** One answer to each quiz of the chapter. */
    quiz?: "right" | "wrong";
    /** One attempt at each JavaScript exercise of the chapter. */
    code?: "passed" | "failed";
    /** `pending`: sent, not reviewed. `returned`: for revision, with a comment. */
    homework?: "pending" | "accepted" | "returned";
};

type ProgressFixtures = {
    /** Marks the chapters as read for the test's new student, one after another. */
    markAsRead: (...chapters: Lesson[]) => Promise<void>;
    /**
     * Brings a chapter into a state: the test's new student does the work, or the student of `otherStudentApi`,
     * and the admin reviews the homework.
     */
    doChapterWork: (
        chapter: CreatedChapter,
        work: ChapterWork,
        otherStudentApi?: Api,
    ) => Promise<void>;
};

const reviews: Record<"accepted" | "returned", ReviewData> = {
    accepted: { status: "ACCEPTED", feedback: "" },
    returned: { status: "REVISION", feedback: "Доопрацюйте відповідь" },
};

async function markChaptersAsRead(
    studentApi: Api,
    chapters: Lesson[],
): Promise<void> {
    for (const { courseId, chapterId } of chapters) {
        await studentApi.chapters.setProgress(courseId, chapterId, true);
    }
}

/** One attempt at each exercise that the work names. */
async function attemptExercises(
    studentApi: Api,
    { courseId, chapterId, exercises }: CreatedChapter,
    { quiz, code }: ChapterWork,
): Promise<void> {
    for (const exercise of exercises) {
        let attempt: AttemptData | undefined;
        if (quiz && exercise.answer !== undefined) {
            const right = exercise.answer;
            // Every quiz has at least two options
            const wrong = right === 0 ? 1 : 0;
            attempt = { answer: quiz === "right" ? right : wrong };
        }
        if (exercise.kind === "CODE" && code) {
            // The app doesn't run the code: it trusts `passed`
            attempt = {
                code: "function solve() {}",
                passed: code === "passed",
            };
        }
        if (attempt) {
            await studentApi.exercises.attemptExercise(
                courseId,
                chapterId,
                exercise.id,
                attempt,
            );
        }
    }
}

export const test = apiTest.extend<ProgressFixtures>({
    markAsRead: async ({ studentApi }, use) => {
        await use((...chapters) => markChaptersAsRead(studentApi, chapters));
    },

    doChapterWork: async ({ adminApi, studentApi }, use) => {
        await use(async (chapter, work, otherStudentApi) => {
            const api = otherStudentApi ?? studentApi;
            const { courseId, chapterId } = chapter;
            if (work.read) await markChaptersAsRead(api, [chapter]);
            await attemptExercises(api, chapter, work);
            if (!work.homework) return;

            await api.homework.submitHomework(courseId, chapterId, workAnswer);
            if (work.homework === "pending") return;

            await adminApi.homework.reviewHomework(
                courseId,
                await api.chapters.getSubmissionId(courseId, chapterId),
                reviews[work.homework],
            );
        });
    },
});
