// plan: specs/homework.plan.md
import { seededUsers } from "@data";
import { expect, test } from "@fixtures";

const chapterTitle = "Перший розділ";

test.describe("Reviewing homework", () => {
    test(
        "[E2E-0904] Student revises returned homework and submits it again",
        { tag: ["@e2e", "@homework"] },
        async ({
            createSubmittedLesson,
            signedInStudent,
            lessonPage,
            openBrowserAs,
        }) => {
            const firstAnswer = "Перша відповідь";
            const secondAnswer = "Друга відповідь: додано тести";
            const comment = "Додайте тести";

            const { courseId, chapterId } =
                await test.step("Create a course with homework that the student has sent", () =>
                    createSubmittedLesson(firstAnswer));

            await test.step("Open the lesson and the tab `ДЗ`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openHomeworkTab();
                await expect(
                    lessonPage.homeworkText("Очікує перевірки"),
                ).toBeVisible();
                await expect(
                    lessonPage.homeworkText(firstAnswer),
                ).toBeVisible();
                await expect(lessonPage.locators.answerInput).toHaveCount(0);
            });

            const admin = await openBrowserAs(seededUsers.admin);
            const review = admin.adminCoursePage.homeworkReview(
                signedInStudent.name,
                chapterTitle,
            );

            await test.step("As the admin, open the course page and the student's row", async () => {
                await admin.adminCoursePage.openById(courseId);
                await review.expand();
                await expect(review.locators.selectedDecision).toHaveText(
                    "На доопрацювання",
                );
                await expect(review.locators.commentInput).toHaveValue("");
            });

            await test.step("Type `Додайте тести` in `Коментар` and click `Зберегти перевірку`", async () => {
                await review.enterComment(comment);
                await review.save();
                await expect(review.locators.savedStatus).toHaveText(
                    "Збережено",
                );
                await expect(review.locators.summary).toHaveText(
                    /Потрібне доопрацювання$/,
                );
            });

            await test.step("As the student, reload the lesson and open `ДЗ`", async () => {
                await lessonPage.reload();
                await lessonPage.openHomeworkTab();
                await expect(
                    lessonPage.homeworkText("Потрібне доопрацювання"),
                ).toBeVisible();
                await expect(lessonPage.homeworkText(comment)).toBeVisible();
                await expect(lessonPage.locators.answerInput).toHaveValue(
                    firstAnswer,
                );
                await expect(
                    lessonPage.locators.resubmitHomeworkButton,
                ).toBeVisible();
            });

            await test.step("Replace the answer with `Друга відповідь: додано тести` and click `Надіслати повторно`", async () => {
                await lessonPage.resubmitHomework(secondAnswer);
                await expect(
                    lessonPage.homeworkText("Очікує перевірки"),
                ).toBeVisible();
                await expect(
                    lessonPage.homeworkText(secondAnswer),
                ).toBeVisible();
                await expect(lessonPage.homeworkText(comment)).toHaveCount(0);
                await expect(lessonPage.locators.answerInput).toHaveCount(0);
                await expect(lessonPage.locators.homeworkButtons).toHaveCount(
                    0,
                );
            });

            await test.step("As the admin, reload the course page and open the row", async () => {
                await admin.adminCoursePage.reload();
                await review.expand();
                await expect(review.locators.summary).toHaveText(
                    /Очікує перевірки$/,
                );
                await expect(review.text(secondAnswer)).toBeVisible();
                await expect(review.locators.commentInput).toHaveValue("");
            });
        },
    );

    test(
        "[E2E-0905] Admin accepts homework and the student can't change it",
        { tag: ["@e2e", "@homework"] },
        async ({
            createSubmittedLesson,
            signedInStudent,
            lessonPage,
            openBrowserAs,
        }) => {
            const answer = "Готова відповідь";
            const comment = "Чудова робота";

            const { courseId, chapterId } =
                await test.step("Create a course with homework that the student has sent", () =>
                    createSubmittedLesson(answer));

            await test.step("Open the lesson and the tab `ДЗ`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openHomeworkTab();
                await expect(
                    lessonPage.homeworkText("Очікує перевірки"),
                ).toBeVisible();
                await expect(lessonPage.homeworkText(answer)).toBeVisible();
            });

            await test.step("As the admin, open the course page and the student's row, choose `Зараховано` in `Рішення`, type `Чудова робота` in `Коментар` and click `Зберегти перевірку`", async () => {
                const admin = await openBrowserAs(seededUsers.admin);
                const review = admin.adminCoursePage.homeworkReview(
                    signedInStudent.name,
                    chapterTitle,
                );
                await admin.adminCoursePage.openById(courseId);
                await review.expand();
                await review.chooseDecision("Зараховано");
                await review.enterComment(comment);
                await review.save();
                await expect(review.locators.savedStatus).toHaveText(
                    "Збережено",
                );
                await expect(review.locators.summary).toHaveText(/Зараховано$/);
            });

            await test.step("As the student, reload the lesson and open `ДЗ`", async () => {
                await lessonPage.reload();
                await lessonPage.openHomeworkTab();
                await expect(
                    lessonPage.homeworkText("Зараховано"),
                ).toBeVisible();
                await expect(lessonPage.homeworkText(comment)).toBeVisible();
                await expect(
                    lessonPage.locators.homeworkAcceptedMark,
                ).toBeVisible();
                await expect(
                    lessonPage.locators.homeworkPanel,
                ).not.toContainText(answer);
                await expect(lessonPage.locators.answerInput).toHaveCount(0);
                await expect(
                    lessonPage.locators.submitHomeworkButton,
                ).toHaveCount(0);
                await expect(
                    lessonPage.locators.resubmitHomeworkButton,
                ).toHaveCount(0);
            });
        },
    );

    test(
        "[E2E-0909] Student sees the line breaks of the admin's comment",
        { tag: ["@e2e", "@homework"] },
        async ({
            createSubmittedLesson,
            adminApi,
            signedInStudent: _,
            lessonPage,
        }) => {
            const { courseId, chapterId } =
                await test.step("Create returned homework with a two-line comment", async () => {
                    const lesson =
                        await createSubmittedLesson("Перша відповідь");
                    await adminApi.homework.reviewHomework(
                        lesson.courseId,
                        lesson.submissionId,
                        { status: "REVISION", feedback: "Рядок А\nРядок Б" },
                    );
                    return lesson;
                });

            await test.step("Open the lesson and the tab `ДЗ`", async () => {
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openHomeworkTab();
                await expect(
                    lessonPage.homeworkText("Потрібне доопрацювання"),
                ).toBeVisible();
                // The rendered text, with the line break: a plain string would accept a space
                await expect(
                    lessonPage.homeworkText("Рядок А Рядок Б"),
                ).toHaveText(/^Рядок А\nРядок Б$/, { useInnerText: true });
            });
        },
    );
});
