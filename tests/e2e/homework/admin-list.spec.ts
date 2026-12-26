// plan: specs/homework.plan.md
import {
    createCourseData,
    createStudentCredentials,
    homeworkTask,
    seededUsers,
} from "@data";
import { expect, test } from "@fixtures";

test.describe("Homework list on the admin course page", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-0906] Admin sees every submission with student, chapter, status and answer",
        { tag: ["@e2e", "@homework"] },
        async ({
            adminApi,
            studentApi,
            registeredStudent,
            openApiAs,
            cleanup,
            adminCoursePage,
        }) => {
            const firstAnswer = "Відповідь **першого** <b>студента</b>";
            const secondAnswer = "Відповідь другого студента";
            const comment = "Чудова робота";

            const { courseId, secondStudent } =
                await test.step("Create two chapters with homework, a submission of a new student in each, and accept the second", async () => {
                    const courseId =
                        await adminApi.courses.createCourse(createCourseData());
                    cleanup.addCourse(courseId);
                    const addChapter = (title: string) =>
                        adminApi.chapters.createChapter(courseId, {
                            title,
                            homework: homeworkTask,
                            published: true,
                        });
                    const chapterA = await addChapter("Розділ А");
                    const chapterB = await addChapter("Розділ Б");

                    const secondApi = await openApiAs();
                    const secondStudent = await secondApi.users.signUp(
                        createStudentCredentials(),
                    );
                    cleanup.addUser(secondStudent.id);

                    await studentApi.enrolments.enrol(courseId);
                    await secondApi.enrolments.enrol(courseId);
                    await studentApi.homework.submitHomework(
                        courseId,
                        chapterA,
                        firstAnswer,
                    );
                    await secondApi.homework.submitHomework(
                        courseId,
                        chapterB,
                        secondAnswer,
                    );
                    const submissionId =
                        await secondApi.chapters.getSubmissionId(
                            courseId,
                            chapterB,
                        );
                    await adminApi.homework.reviewHomework(
                        courseId,
                        submissionId,
                        { status: "ACCEPTED", feedback: comment },
                    );
                    return { courseId, secondStudent };
                });

            const firstReview = adminCoursePage.homeworkReview(
                registeredStudent.name,
                "Розділ А",
            );
            const secondReview = adminCoursePage.homeworkReview(
                secondStudent.name,
                "Розділ Б",
            );

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(firstReview.locators.summary).toBeVisible();
                await expect(firstReview.locators.summary).toHaveText(
                    `${registeredStudent.name} · Розділ А · Очікує перевірки`,
                );
                await expect(secondReview.locators.summary).toBeVisible();
                await expect(secondReview.locators.summary).toHaveText(
                    `${secondStudent.name} · Розділ Б · Зараховано`,
                );
            });

            await test.step("Open the first row", async () => {
                await firstReview.expand();
                await expect(
                    firstReview.text(registeredStudent.email),
                ).toBeVisible();
                await expect(firstReview.text(firstAnswer)).toBeVisible();
                await expect(firstReview.locators.selectedDecision).toHaveText(
                    "На доопрацювання",
                );
                await expect(firstReview.locators.decisionOptions).toHaveText([
                    "На доопрацювання",
                    "Зараховано",
                ]);
                await expect(firstReview.locators.commentInput).toHaveValue("");
                await expect(firstReview.locators.saveButton).toBeVisible();
            });

            await test.step("Open the second row", async () => {
                await secondReview.expand();
                await expect(
                    secondReview.text(secondStudent.email),
                ).toBeVisible();
                await expect(secondReview.text(secondAnswer)).toBeVisible();
                await expect(secondReview.locators.selectedDecision).toHaveText(
                    "Зараховано",
                );
                await expect(secondReview.locators.commentInput).toHaveValue(
                    comment,
                );
            });
        },
    );

    test(
        "[E2E-0907] Admin's own homework appears in the list without enrolling the admin",
        { tag: ["@e2e", "@homework"] },
        async ({ adminApi, cleanup, adminCoursePage }) => {
            const answer = "Відповідь адміністратора";

            const courseId =
                await test.step("Create a chapter with homework and send it as the admin", async () => {
                    const id =
                        await adminApi.courses.createCourse(createCourseData());
                    cleanup.addCourse(id);
                    const chapterId = await adminApi.chapters.createChapter(
                        id,
                        {
                            title: "Перший розділ",
                            homework: homeworkTask,
                            published: true,
                        },
                    );
                    await adminApi.homework.submitHomework(
                        id,
                        chapterId,
                        answer,
                    );
                    return id;
                });

            const review = adminCoursePage.homeworkReview(
                "Адміністратор",
                "Перший розділ",
            );

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(review.locators.summary).toBeVisible();
                await expect(review.locators.summary).toHaveText(
                    "Адміністратор · Перший розділ · Очікує перевірки",
                );
                await expect(
                    adminCoursePage.locators.participantsHeading,
                ).toHaveText("Учасники (0)");
            });

            await test.step("Open the row", async () => {
                await review.expand();
                await expect(
                    review.text(seededUsers.admin.email),
                ).toBeVisible();
                await expect(review.text(answer)).toBeVisible();
            });
        },
    );

    test(
        "[E2E-0908] A course without submissions says that there is no work to review",
        { tag: ["@e2e", "@homework"] },
        async ({ adminApi, cleanup, adminCoursePage }) => {
            const courseId = await test.step("Create a course", async () => {
                const id =
                    await adminApi.courses.createCourse(createCourseData());
                cleanup.addCourse(id);
                return id;
            });

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(
                    adminCoursePage.locators.noHomeworkMessage,
                ).toBeVisible();
            });
        },
    );
});
