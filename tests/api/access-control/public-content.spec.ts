// plan: specs/access-control.plan.md
import { createCourseData } from "@data";
import { expect, test, type Api, type Cleanup } from "@fixtures";
import { chapterTitle, textFile } from "./access-control.data";

const quiz = {
    title: "SECRET-QUIZ-TITLE",
    kind: "QUIZ" as const,
    prompt: "SECRET-QUIZ-PROMPT",
    options: ["SECRET-OPTION-1", "SECRET-OPTION-2"],
    answer: 0,
};

const code = {
    title: "SECRET-CODE-TITLE",
    kind: "CODE" as const,
    prompt: "SECRET-CODE-PROMPT",
    starter: "// SECRET-STARTER",
    tests: [{ input: ["SECRET-INPUT"], expected: "SECRET-EXPECTED" }],
};

const fileName = "SECRET-FILE.txt";
const fileText = "SECRET-FILE-CONTENT";

/** Every private text of the course. The IDs of the exercises and the file are private too. */
const privateTexts = [
    quiz.title,
    quiz.prompt,
    ...quiz.options,
    code.title,
    code.prompt,
    code.starter,
    "SECRET-INPUT",
    "SECRET-EXPECTED",
    fileName,
    fileText,
];

/** A published course whose chapter has both exercises and a file. */
async function createCourseWithExercisesAndFile(
    adminApi: Api,
    cleanup: Cleanup,
) {
    const courseId = await adminApi.courses.createCourse(createCourseData());
    cleanup.addCourse(courseId);
    const chapterId = await adminApi.chapters.createChapter(courseId, {
        title: chapterTitle,
        published: true,
    });
    const quizId = await adminApi.exercises.createExercise(
        courseId,
        chapterId,
        quiz,
    );
    const codeId = await adminApi.exercises.createExercise(
        courseId,
        chapterId,
        code,
    );
    const fileId = await adminApi.attachments.uploadAttachment(
        courseId,
        textFile(fileName, fileText),
    );
    return {
        courseId,
        privateValues: [...privateTexts, quizId, codeId, fileId],
    };
}

test.describe("Public course responses hide exercises and files", () => {
    const senderCases = [
        {
            testId: "API-0796",
            title: "Guest gets no exercises or files of a course",
            sender: "guestApi",
        },
        {
            testId: "API-0797",
            title: "Unenrolled student gets no exercises or files",
            sender: "studentApi",
        },
    ] as const;

    for (const row of senderCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@access-control"] },
            async ({ adminApi, guestApi, studentApi, cleanup }) => {
                const sender = { guestApi, studentApi }[row.sender];

                const course =
                    await test.step("Create a published course with exercises and a file", () =>
                        createCourseWithExercisesAndFile(adminApi, cleanup));

                await test.step("Send `GET /api/courses/<courseId>`", async () => {
                    const response = await sender.courses.getCourseRequest(
                        course.courseId,
                    );
                    expect(response.status()).toBe(200);
                    const body = await response.text();
                    expect(body).toContain(chapterTitle);
                    expect(
                        course.privateValues.filter((value) =>
                            body.includes(value),
                        ),
                    ).toEqual([]);
                });

                await test.step("Request the page `GET /courses/<courseId>`", async () => {
                    const response =
                        await sender.courses.getCoursePageHtmlRequest(
                            course.courseId,
                        );
                    expect(response.status()).toBe(200);
                    const html = await response.text();
                    expect(html).toContain(chapterTitle);
                    expect(
                        course.privateValues.filter((value) =>
                            html.includes(value),
                        ),
                    ).toEqual([]);
                });
            },
        );
    }
});
