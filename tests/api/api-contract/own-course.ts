// The course that the specs of this area send their requests about
import type { User } from "@api";
import type { Api } from "@fixtures";
import { quizBody } from "./api-contract.data";

export type OwnCourse = {
    courseId: string;
    chapterId: string;
    quizId: string;
    /** The enrolled student's homework, not reviewed. */
    submissionId: string;
    studentEmail: string;
};

/** A published course with one chapter and one quiz; the test's new student is enrolled and has sent homework. */
export async function createOwnCourse({
    createSubmittedLesson,
    adminApi,
    registeredStudent,
}: {
    createSubmittedLesson: (
        answer: string,
    ) => Promise<Omit<OwnCourse, "quizId" | "studentEmail">>;
    adminApi: Api;
    registeredStudent: Pick<User, "email">;
}): Promise<OwnCourse> {
    const { courseId, chapterId, submissionId } =
        await createSubmittedLesson("Відповідь");
    const quizId = await adminApi.exercises.createExercise(
        courseId,
        chapterId,
        quizBody,
    );
    return {
        courseId,
        chapterId,
        quizId,
        submissionId,
        studentEmail: registeredStudent.email,
    };
}
