// plan: specs/completion.plan.md
import { blankHomework, homeworkTask, quizExercise, sumExercise } from "@data";
import { expect, test, type ChapterWork } from "@fixtures";

type Row = {
    testId: string;
    title: string;
    work: ChapterWork;
    badge: string;
    counter: string;
    percent: string;
};

const incomplete = {
    badge: "У процесі",
    counter: "Завершено розділів: 0 / 1",
    percent: "0%",
};
const complete = {
    badge: "Завершено",
    counter: "Завершено розділів: 1 / 1",
    percent: "100%",
};

test.describe("Completing a chapter", () => {
    const rows: Row[] = [
        {
            testId: "E2E-1011",
            title: "Reading alone doesn't complete a chapter",
            work: { read: true },
            ...incomplete,
        },
        {
            testId: "E2E-1012",
            title: "A read chapter with all work done is complete",
            work: {
                read: true,
                quiz: "right",
                code: "passed",
                homework: "accepted",
            },
            ...complete,
        },
        {
            testId: "E2E-1013",
            title: "An unread chapter isn't complete",
            work: { quiz: "right", code: "passed", homework: "accepted" },
            ...incomplete,
        },
        {
            testId: "E2E-1014",
            title: "A wrong quiz answer keeps the chapter incomplete",
            work: {
                read: true,
                quiz: "wrong",
                code: "passed",
                homework: "accepted",
            },
            ...incomplete,
        },
        {
            testId: "E2E-1015",
            title: "A failed JavaScript exercise keeps the chapter incomplete",
            work: {
                read: true,
                quiz: "right",
                code: "failed",
                homework: "accepted",
            },
            ...incomplete,
        },
        {
            testId: "E2E-1016",
            title: "Homework that isn't sent keeps the chapter incomplete",
            work: { read: true, quiz: "right", code: "passed" },
            ...incomplete,
        },
        {
            testId: "E2E-1017",
            title: "Pending homework keeps the chapter incomplete",
            work: {
                read: true,
                quiz: "right",
                code: "passed",
                homework: "pending",
            },
            ...incomplete,
        },
        {
            testId: "E2E-1018",
            title: "Returned homework keeps the chapter incomplete",
            work: {
                read: true,
                quiz: "right",
                code: "passed",
                homework: "returned",
            },
            ...incomplete,
        },
    ];

    for (const row of rows) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@completion"] },
            async ({
                createEnrolledCourse,
                doChapterWork,
                signedInStudent: _,
                dashboardPage,
            }) => {
                const { title } =
                    await test.step("Create a chapter with homework, a quiz and a JavaScript exercise, and do the row's work", async () => {
                        const course = await createEnrolledCourse({
                            homework: homeworkTask,
                            exercises: [quizExercise, sumExercise],
                        });
                        await doChapterWork(course.chapters[0], row.work);
                        return course;
                    });

                await test.step("Open the dashboard", async () => {
                    const card = dashboardPage.courseCard(title);
                    await dashboardPage.open();
                    await expect(card.locators.statusBadge).toHaveText(
                        row.badge,
                    );
                    await expect(card.locators.completedChapters).toHaveText(
                        row.counter,
                    );
                    await expect(card.locators.percent).toHaveText(row.percent);
                });
            },
        );
    }

    test(
        "[E2E-1019] Homework of only whitespace isn't needed for completion",
        { tag: ["@e2e", "@completion"] },
        async ({
            createEnrolledCourse,
            markAsRead,
            signedInStudent: _,
            dashboardPage,
        }) => {
            const course =
                await test.step("Create a chapter whose homework is only whitespace", () =>
                    createEnrolledCourse({ homework: blankHomework }));

            const card = dashboardPage.courseCard(course.title);

            await test.step("Open the dashboard", async () => {
                await dashboardPage.open();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 0 / 1",
                );
                await expect(card.locators.percent).toHaveText("0%");
            });

            await test.step("Mark the chapter as read through the API and reload the page", async () => {
                await markAsRead(course.chapters[0]);
                await dashboardPage.reload();
                await expect(card.locators.statusBadge).toHaveText("Завершено");
                await expect(card.locators.completedChapters).toHaveText(
                    "Завершено розділів: 1 / 1",
                );
                await expect(card.locators.percent).toHaveText("100%");
            });
        },
    );
});
