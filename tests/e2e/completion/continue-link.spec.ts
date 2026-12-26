// plan: specs/completion.plan.md
import { homeworkTask, quizExercise } from "@data";
import { expect, test, type ChapterWork } from "@fixtures";

/** A chapter's states, named as in the plan. */
const states = {
    done: { read: true, quiz: "right", homework: "accepted" },
    notRead: { quiz: "right", homework: "accepted" },
    quizWrong: { read: true, quiz: "wrong", homework: "accepted" },
    noHomework: { read: true, quiz: "right" },
    returned: { read: true, quiz: "right", homework: "returned" },
    pending: { read: true, quiz: "right", homework: "pending" },
    untouched: {},
} satisfies Record<string, ChapterWork>;

/** A chapter with homework and one quiz. */
const chapter = (title: string) => ({
    title,
    homework: homeworkTask,
    exercises: [quizExercise],
});

test.describe("Continuing a course", () => {
    const rows = [
        {
            testId: "E2E-1004",
            title: "Continue opens the first unread chapter",
            first: states.done,
            second: states.notRead,
            third: states.untouched,
            counter: "Завершено розділів: 1 / 3",
            target: 1,
        },
        {
            testId: "E2E-1005",
            title: "Continue opens a chapter with a quiz that isn't passed",
            first: states.done,
            second: states.quizWrong,
            third: states.untouched,
            counter: "Завершено розділів: 1 / 3",
            target: 1,
        },
        {
            testId: "E2E-1006",
            title: "Continue opens a chapter whose homework isn't sent",
            first: states.done,
            second: states.noHomework,
            third: states.untouched,
            counter: "Завершено розділів: 1 / 3",
            target: 1,
        },
        {
            testId: "E2E-1007",
            title: "Continue opens a chapter whose homework is returned",
            first: states.done,
            second: states.returned,
            third: states.untouched,
            counter: "Завершено розділів: 1 / 3",
            target: 1,
        },
        {
            testId: "E2E-1008",
            title: "Continue skips a chapter that only waits for a review",
            first: states.pending,
            second: states.done,
            third: states.untouched,
            counter: "Завершено розділів: 1 / 3",
            target: 2,
        },
        {
            testId: "E2E-1009",
            title: "Continue opens the chapter that waits for a review if nothing else",
            first: states.done,
            second: states.pending,
            third: states.done,
            counter: "Завершено розділів: 2 / 3",
            target: 1,
        },
        {
            testId: "E2E-1010",
            title: "Continue opens the first chapter of a completed course",
            first: states.done,
            second: states.done,
            third: states.done,
            counter: "Завершено розділів: 3 / 3",
            target: 0,
        },
    ] as const;

    for (const row of rows) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@completion"] },
            async ({
                createEnrolledCourse,
                doChapterWork,
                signedInStudent: _,
                dashboardPage,
                lessonPage,
                page,
            }) => {
                const course =
                    await test.step("Create a course with three chapters and bring each into its state", async () => {
                        const created = await createEnrolledCourse(
                            chapter("Перший"),
                            chapter("Другий"),
                            chapter("Третій"),
                        );
                        const [first, second, third] = created.chapters;
                        await doChapterWork(first, row.first);
                        await doChapterWork(second, row.second);
                        await doChapterWork(third, row.third);
                        return created;
                    });

                const card = dashboardPage.courseCard(course.title);
                const target = course.chapters[row.target];

                await test.step("Open the dashboard", async () => {
                    await dashboardPage.open();
                    await expect(card.locators.completedChapters).toHaveText(
                        row.counter,
                    );
                });

                await test.step("Click `Продовжити →` on the card", async () => {
                    await card.continueLearning();
                    await expect(page).toHaveURL(
                        `/learn/${course.courseId}/${target.chapterId}`,
                    );
                    await expect(
                        lessonPage.chapterHeading(target.title),
                    ).toBeVisible();
                });
            },
        );
    }
});
