// plan: specs/participants.plan.md
import { messages, seededUsers } from "@data";
import { expect, test, type Api } from "@fixtures";
import { chapterTitle } from "./participants.data";

const draftTitle = "Чернетка розділу";
const adminName = "Адміністратор";

test.describe("An admin as a participant", () => {
    test.use({ signedInAs: seededUsers.admin });

    const joinCases = [
        {
            testId: "E2E-1407",
            title: "Admin added by e-mail is a participant until revoked",
            join: (adminApi: Api, courseId: string) =>
                adminApi.enrolments.addStudent(
                    courseId,
                    seededUsers.admin.email,
                ),
        },
        {
            testId: "E2E-1408",
            title: "Admin who enrolled is a participant until revoked",
            join: (adminApi: Api, courseId: string) =>
                adminApi.enrolments.enrol(courseId),
        },
    ];

    for (const row of joinCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@participants"] },
            async ({
                createCourse,
                adminApi,
                adminCoursePage,
                dashboardPage,
                lessonPage,
            }) => {
                const { email } = seededUsers.admin;
                const participant = adminCoursePage.participantRow(email);

                const { courseId, title, chapterId } =
                    await test.step("Create a course and make the admin its participant", async () => {
                        const course = await createCourse(
                            {},
                            { title: draftTitle, published: false },
                        );
                        await row.join(adminApi, course.courseId);
                        const [{ chapterId }] = course.chapters;
                        return {
                            courseId: course.courseId,
                            title: course.title,
                            chapterId,
                        };
                    });

                const card = dashboardPage.courseCard(title);

                await test.step("Open the admin course page", async () => {
                    await adminCoursePage.openById(courseId);
                    await expect(
                        adminCoursePage.participantsCount(1),
                    ).toBeVisible();
                    await expect(
                        adminCoursePage.locators.participantItems,
                    ).toHaveCount(1);
                    await expect(participant.locators.name).toHaveText(
                        adminName,
                    );
                    await expect(participant.locators.email).toHaveText(email);
                });

                await test.step("Open `/dashboard`", async () => {
                    await dashboardPage.open();
                    await expect(card.locators.statusBadge).toHaveText(
                        "У процесі",
                    );
                    await expect(card.locators.percent).toHaveText("0%");
                });

                await test.step("Open the admin course page, click `Відкликати доступ` and accept the confirm", async () => {
                    await adminCoursePage.openById(courseId);
                    const confirmText =
                        await adminCoursePage.revokeAccessAndGetConfirmText(
                            courseId,
                            email,
                        );
                    expect(confirmText).toBe(
                        messages.revokeAccessConfirm(email),
                    );
                    await expect(
                        adminCoursePage.participantsCount(0),
                    ).toBeVisible();
                    await expect(
                        adminCoursePage.locators.participantItems,
                    ).toHaveCount(0);
                });

                await test.step("Open `/dashboard`", async () => {
                    await dashboardPage.open();
                    await expect(dashboardPage.locators.heading).toBeVisible();
                    await expect(card.locators.root).toHaveCount(0);
                });

                await test.step("Open `/learn/<courseId>/<chapterId>` of `Перший розділ`", async () => {
                    await lessonPage.openById(courseId, chapterId);
                    await expect(
                        lessonPage.chapterHeading(chapterTitle),
                    ).toBeVisible();
                    await expect(
                        lessonPage.chapterLink(`2. ${draftTitle}`),
                    ).toBeVisible();
                });
            },
        );
    }
});
