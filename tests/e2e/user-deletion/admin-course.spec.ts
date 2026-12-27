// plan: specs/accounts-gaps.plan.md
import { homeworkTask, seededUsers } from "@data";
import { expect, test } from "@fixtures";

test.describe("Deleted user on the admin's course page", () => {
    test.use({ signedInAs: seededUsers.admin });

    test(
        "[E2E-1701] A deleted user leaves the course's participants and homework list",
        { tag: ["@e2e", "@user-deletion"] },
        async ({
            adminApi,
            registeredStudent,
            signUpAnotherStudent,
            createEnrolledCourse,
            doChapterWork,
            adminCoursePage,
        }) => {
            const { courseId, chapterTitle, second } =
                await test.step("Create the course, and two new students who enrol and send homework", async () => {
                    const {
                        courseId,
                        chapters: [chapter],
                    } = await createEnrolledCourse({ homework: homeworkTask });
                    await doChapterWork(chapter, { homework: "pending" });
                    const second = await signUpAnotherStudent();
                    await second.api.enrolments.enrol(courseId);
                    await doChapterWork(
                        chapter,
                        { homework: "pending" },
                        second.api,
                    );
                    return { courseId, chapterTitle: chapter.title, second };
                });

            const first = registeredStudent;
            const firstRow = adminCoursePage.participantRow(first.email);
            const secondRow = adminCoursePage.participantRow(second.email);
            const firstReview = adminCoursePage.homeworkReview(
                first.name,
                chapterTitle,
            );
            const secondReview = adminCoursePage.homeworkReview(
                second.name,
                chapterTitle,
            );

            await test.step("Open the course's admin page", async () => {
                await adminCoursePage.openById(courseId);

                await expect(
                    adminCoursePage.participantsCount(2),
                ).toBeVisible();
                await expect(firstRow.locators.name).toHaveText(first.name);
                await expect(firstRow.locators.email).toHaveText(first.email);
                await expect(secondRow.locators.name).toHaveText(second.name);
                await expect(secondRow.locators.email).toHaveText(second.email);
                await expect(firstReview.locators.summary).toHaveText(
                    `${first.name} · ${chapterTitle} · Очікує перевірки`,
                );
                await expect(secondReview.locators.summary).toHaveText(
                    `${second.name} · ${chapterTitle} · Очікує перевірки`,
                );
            });

            await test.step("Delete the first student through the API and reload the page", async () => {
                await adminApi.users.deleteUser(first.id);
                await adminCoursePage.reload();

                await expect(
                    adminCoursePage.participantsCount(1),
                ).toBeVisible();
                await expect(firstRow.locators.root).toBeHidden();
                await expect(
                    adminCoursePage.locators.homeworkSection,
                ).not.toContainText(first.name);
            });

            await test.step("Look at the second student", async () => {
                await expect(secondRow.locators.name).toHaveText(second.name);
                await expect(secondRow.locators.email).toHaveText(second.email);
                await expect(secondReview.locators.summary).toHaveText(
                    `${second.name} · ${chapterTitle} · Очікує перевірки`,
                );
            });
        },
    );
});
