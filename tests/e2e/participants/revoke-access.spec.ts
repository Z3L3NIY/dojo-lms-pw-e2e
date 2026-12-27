// plan: specs/participants.plan.md
import {
    answerBeforeRevoke,
    createStudentCredentials,
    messages,
    seededUsers,
} from "@data";
import { expect, test } from "@fixtures";
import { chapterTitle, notes } from "./participants.data";

test.describe("Revoking access on the admin course page", () => {
    test.use({ signedInAs: seededUsers.admin });

    test.describe("Actions on an open lesson", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 403",
                        url: "/progress",
                        reason: "A removed student can't mark a chapter as read",
                    },
                ],
                { scope: "test" },
            ],
        });

        test(
            "[E2E-1405] Admin revokes access after the confirm, and the course closes for the student",
            { tag: ["@e2e", "@participants"] },
            async ({
                createCourse,
                adminApi,
                openApiAs,
                cleanup,
                registeredStudent,
                adminCoursePage,
                openBrowserAs,
            }) => {
                const { email } = registeredStudent;

                const { courseId, chapterId, title, secondEmail } =
                    await test.step("Create a course and add two new students", async () => {
                        const course = await createCourse({ notes });
                        const [{ chapterId }] = course.chapters;
                        const secondApi = await openApiAs();
                        const second = await secondApi.users.signUp(
                            createStudentCredentials(),
                        );
                        cleanup.addUser(second.id);
                        await adminApi.enrolments.addStudent(
                            course.courseId,
                            email,
                        );
                        await adminApi.enrolments.addStudent(
                            course.courseId,
                            second.email,
                        );
                        return {
                            courseId: course.courseId,
                            chapterId,
                            title: course.title,
                            secondEmail: second.email,
                        };
                    });

                const lessonUrl = `/learn/${courseId}/${chapterId}`;

                await test.step("Open the admin course page", async () => {
                    await adminCoursePage.openById(courseId);
                    await expect(
                        adminCoursePage.participantsCount(2),
                    ).toBeVisible();
                    await expect(
                        adminCoursePage.participantRow(email).locators.email,
                    ).toBeVisible();
                    await expect(
                        adminCoursePage.participantRow(secondEmail).locators
                            .email,
                    ).toBeVisible();
                });

                const student = await openBrowserAs(registeredStudent);

                await test.step("As the first student, open `/dashboard`", async () => {
                    await student.dashboardPage.open();
                    await expect(
                        student.dashboardPage.courseCard(title).locators.root,
                    ).toBeVisible();
                });

                await test.step("As the student, open `/learn/<courseId>/<chapterId>`", async () => {
                    await student.lessonPage.openById(courseId, chapterId);
                    await expect(
                        student.lessonPage.chapterHeading(chapterTitle),
                    ).toBeVisible();
                });

                await test.step("As the admin, click `Відкликати доступ` in the first student's list item and accept the confirm", async () => {
                    const confirmText =
                        await adminCoursePage.revokeAccessAndGetConfirmText(
                            courseId,
                            email,
                        );
                    expect(confirmText).toBe(
                        messages.revokeAccessConfirm(email),
                    );
                    await expect(
                        adminCoursePage.participantsCount(1),
                    ).toBeVisible();
                    await expect(
                        adminCoursePage.participantRow(email).locators.email,
                    ).toHaveCount(0);
                    await expect(
                        adminCoursePage.participantRow(secondEmail).locators
                            .email,
                    ).toBeVisible();
                });

                await test.step("Reload the page", async () => {
                    await adminCoursePage.reload();
                    await expect(
                        adminCoursePage.participantsCount(1),
                    ).toBeVisible();
                    await expect(
                        adminCoursePage.locators.participantItems,
                    ).toHaveCount(1);
                    await expect(
                        adminCoursePage.participantRow(secondEmail).locators
                            .email,
                    ).toBeVisible();
                });

                await test.step("As the student, click `Позначити як прочитане` on the lesson that is still open", async () => {
                    await student.lessonPage.attemptMarkAsRead();
                    await expect(
                        student.lessonPage.locators.readMarkError,
                    ).toHaveText(messages.enrolFirst);
                    await expect(student.page).toHaveURL(lessonUrl);
                });

                await test.step("As the student, reload the lesson", async () => {
                    await student.lessonPage.reload();
                    await expect(student.page).toHaveURL("/courses");
                });

                await test.step("As the student, open `/dashboard`", async () => {
                    await student.dashboardPage.open();
                    await expect(
                        student.dashboardPage.locators.emptyStateMessage,
                    ).toBeVisible();
                });

                await test.step("As the student, open `/courses/<courseId>`", async () => {
                    await student.coursePage.openById(courseId);
                    await expect(
                        student.coursePage.locators.enrolButton,
                    ).toBeVisible();
                    await expect(
                        student.coursePage.chapterItem(chapterTitle),
                    ).toBeVisible();
                    await expect(
                        student.coursePage.chapterLink(chapterTitle),
                    ).toHaveCount(0);
                });
            },
        );
    });

    test(
        "[E2E-1406] Admin reviews the homework of a removed student",
        { tag: ["@e2e", "@participants"] },
        async ({
            createRevokedSubmittedLesson,
            registeredStudent,
            adminCoursePage,
        }) => {
            const { name, email } = registeredStudent;

            const { courseId } =
                await test.step("Send homework as a new student and revoke the access", () =>
                    createRevokedSubmittedLesson(answerBeforeRevoke));

            const review = adminCoursePage.homeworkReview(name, chapterTitle);
            const row = (status: string) =>
                `${name} · ${chapterTitle} · ${status}`;

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(
                    adminCoursePage.participantsCount(0),
                ).toBeVisible();
                await expect(review.locators.summary).toHaveText(
                    row("Очікує перевірки"),
                );
            });

            await test.step("Expand the row", async () => {
                await review.expand();
                await expect(review.text(email)).toBeVisible();
                await expect(review.text(answerBeforeRevoke)).toBeVisible();
            });

            await test.step("Choose `Зараховано` in `Рішення`, type `Чудова робота` in `Коментар` and click `Зберегти перевірку`", async () => {
                await review.chooseDecision("Зараховано");
                await review.enterComment("Чудова робота");
                await review.save();
                await expect(review.locators.savedStatus).toHaveText(
                    "Збережено",
                );
                await expect(review.locators.summary).toHaveText(
                    row("Зараховано"),
                );
            });

            await test.step("Reload the page", async () => {
                await adminCoursePage.reload();
                await expect(review.locators.summary).toHaveText(
                    row("Зараховано"),
                );
                await expect(
                    adminCoursePage.participantsCount(0),
                ).toBeVisible();
            });
        },
    );
});
