// plan: specs/participants.plan.md
import { createStudentCredentials, messages, seededUsers } from "@data";
import { expect, test } from "@fixtures";
import { chapterTitle, notes } from "./participants.data";

test.describe("Adding a participant on the admin course page", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-1401] Admin adds a registered student by e-mail, and the student gets the course",
        { tag: ["@e2e", "@participants"] },
        async ({
            createCourse,
            registeredStudent,
            adminCoursePage,
            openBrowserAs,
        }) => {
            const { courseId, title } =
                await test.step("Create a published course", () =>
                    createCourse({ notes }));

            const { email, name } = registeredStudent;
            const row = adminCoursePage.participantRow(email);

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(
                    adminCoursePage.participantsCount(0),
                ).toBeVisible();
                await expect(
                    adminCoursePage.locators.participantItems,
                ).toHaveCount(0);
            });

            await test.step("Fill `Email студента` with the student's e-mail and click `Додати учасника`", async () => {
                await adminCoursePage.addStudent(courseId, email);
                await expect(
                    adminCoursePage.participantsCount(1),
                ).toBeVisible();
                await expect(
                    adminCoursePage.locators.participantItems,
                ).toHaveCount(1);
                await expect(row.locators.name).toHaveText(name);
                await expect(row.locators.email).toHaveText(email);
                await expect(row.locators.revokeAccessButton).toBeVisible();
                await expect(
                    adminCoursePage.locators.participantSavedStatus,
                ).toHaveText("Збережено");
                await expect(
                    adminCoursePage.locators.studentEmailInput,
                ).toHaveValue(email);
            });

            await test.step("Reload the page", async () => {
                await adminCoursePage.reload();
                await expect(
                    adminCoursePage.participantsCount(1),
                ).toBeVisible();
                await expect(row.locators.email).toHaveText(email);
            });

            const student = await openBrowserAs(registeredStudent);
            const card = student.dashboardPage.courseCard(title);

            await test.step("As the student, open `/dashboard`", async () => {
                await student.dashboardPage.open();
                await expect(card.locators.statusBadge).toHaveText("У процесі");
                await expect(card.locators.percent).toHaveText("0%");
            });

            await test.step("As the student, click `Продовжити →` in the card", async () => {
                await card.continueLearning();
                await expect(
                    student.lessonPage.chapterHeading(chapterTitle),
                ).toBeVisible();
                await expect(student.lessonPage.noteText(notes)).toBeVisible();
            });
        },
    );

    test.describe("Rejected e-mails", () => {
        test.use({
            ignoredConsoleErrors: [
                [
                    {
                        message: "status of 404",
                        url: "/students",
                        reason: "An unknown e-mail is rejected with 404",
                    },
                    {
                        message: "status of 400",
                        url: "/students",
                        reason: "A wrong e-mail is rejected with 400",
                    },
                ],
                { scope: "test" },
            ],
        });

        const rejectedCases = [
            {
                testId: "E2E-1402",
                title: "Unknown e-mail can't be added",
                value: () => createStudentCredentials().email,
                error: messages.userNotFound,
            },
            {
                testId: "E2E-1403",
                title: "E-mail without a domain is wrong",
                value: () => "a@b",
                error: messages.invalidEmail,
            },
        ];

        for (const row of rejectedCases) {
            test(
                `[${row.testId}] ${row.title}`,
                { tag: ["@e2e", "@participants"] },
                async ({ createCourse, adminCoursePage }) => {
                    const { courseId } =
                        await test.step("Create a published course", () =>
                            createCourse({ notes }));

                    await test.step("Open the admin course page", async () => {
                        await adminCoursePage.openById(courseId);
                        await expect(
                            adminCoursePage.participantsCount(0),
                        ).toBeVisible();
                    });

                    await test.step("Fill `Email студента` with the value from the table and click `Додати учасника`", async () => {
                        await adminCoursePage.attemptAddStudent(row.value());
                        await expect(
                            adminCoursePage.locators.participantError,
                        ).toHaveText(row.error);
                        await expect(
                            adminCoursePage.participantsCount(0),
                        ).toBeVisible();
                        await expect(
                            adminCoursePage.locators.participantItems,
                        ).toHaveCount(0);
                    });

                    await test.step("Reload the page", async () => {
                        await adminCoursePage.reload();
                        await expect(
                            adminCoursePage.participantsCount(0),
                        ).toBeVisible();
                    });
                },
            );
        }
    });

    test(
        "[E2E-1404] Adding an existing participant again adds no second entry",
        { tag: ["@e2e", "@participants"] },
        async ({
            createCourse,
            adminApi,
            registeredStudent,
            adminCoursePage,
        }) => {
            const { email } = registeredStudent;
            const row = adminCoursePage.participantRow(email);

            const courseId =
                await test.step("Create a course and add the student", async () => {
                    const { courseId } = await createCourse({ notes });
                    await adminApi.enrolments.addStudent(courseId, email);
                    return courseId;
                });

            await test.step("Open the admin course page", async () => {
                await adminCoursePage.openById(courseId);
                await expect(
                    adminCoursePage.participantsCount(1),
                ).toBeVisible();
                await expect(row.locators.email).toHaveText(email);
            });

            await test.step("Fill `Email студента` with the student's e-mail and click `Додати учасника`", async () => {
                await adminCoursePage.addStudent(courseId, email);
                await expect(
                    adminCoursePage.locators.participantSavedStatus,
                ).toHaveText("Збережено");
                await expect(
                    adminCoursePage.locators.participantError,
                ).toHaveCount(0);
            });

            await test.step("Reload the page", async () => {
                await adminCoursePage.reload();
                await expect(
                    adminCoursePage.participantsCount(1),
                ).toBeVisible();
                await expect(
                    adminCoursePage.locators.participantItems,
                ).toHaveCount(1);
            });
        },
    );
});
