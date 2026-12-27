// plan: specs/admin-chapters.plan.md
import type { Locator } from "@playwright/test";
import { messages, quizExercise, seededUsers, textFile } from "@data";
import { expect, test, type PageObjects } from "@fixtures";

const chapterTitle = "Перший розділ";
const fileName = "material.txt";

/** What a row works on. */
type Target = {
    adminCoursePage: PageObjects["adminCoursePage"];
    adminChapterPage: PageObjects["adminChapterPage"];
    courseId: string;
    chapterId: string;
    email: string;
};

type CancelCase = {
    testId: string;
    title: string;
    /** The route of the page. */
    path: (target: Target) => string;
    open: (target: Target) => Promise<void>;
    /** Clicks the delete button, dismisses the confirm and returns its text. */
    cancel: (target: Target) => Promise<string>;
    confirmText: (target: Target) => string;
    /** What must be visible before and after. */
    kept: (target: Target) => Locator[];
};

const coursePath = ({ courseId }: Target): string =>
    `/admin/courses/${courseId}`;

const chapterPath = ({ courseId, chapterId }: Target): string =>
    `/admin/courses/${courseId}/chapters/${chapterId}`;

const openCourse = ({ adminCoursePage, courseId }: Target): Promise<void> =>
    adminCoursePage.openById(courseId);

const openChapter = ({
    adminChapterPage,
    courseId,
    chapterId,
}: Target): Promise<void> => adminChapterPage.openById(courseId, chapterId);

const cancelCases: CancelCase[] = [
    {
        testId: "E2E-1316",
        title: "Cancelling keeps the chapter",
        path: chapterPath,
        open: openChapter,
        cancel: ({ adminChapterPage }) =>
            adminChapterPage.cancelDeleteChapterAndGetConfirmText(),
        confirmText: () => messages.deleteChapterConfirm,
        kept: ({ adminChapterPage }) => [
            adminChapterPage.chapterHeading(chapterTitle),
        ],
    },
    {
        testId: "E2E-1317",
        title: "Cancelling keeps the exercise",
        path: chapterPath,
        open: openChapter,
        cancel: async ({ adminChapterPage }) => {
            const editor = adminChapterPage.exerciseEditor(
                quizExercise.title,
                "Тест",
            );
            await editor.expand();
            return editor.cancelDeleteAndGetConfirmText();
        },
        confirmText: () => messages.deleteExerciseConfirm,
        kept: ({ adminChapterPage }) => [adminChapterPage.exercisesHeading(1)],
    },
    {
        testId: "E2E-1318",
        title: "Cancelling keeps the course file",
        path: coursePath,
        open: openCourse,
        cancel: ({ adminCoursePage }) =>
            adminCoursePage.cancelDeleteFileAndGetConfirmText(),
        confirmText: () => messages.deleteFileConfirm(fileName),
        kept: ({ adminCoursePage }) => [adminCoursePage.fileLink(fileName)],
    },
    {
        testId: "E2E-1319",
        title: "Cancelling keeps the participant's enrolment",
        path: coursePath,
        open: openCourse,
        cancel: ({ adminCoursePage }) =>
            adminCoursePage.cancelRevokeAccessAndGetConfirmText(),
        confirmText: ({ email }) => messages.revokeAccessConfirm(email),
        kept: ({ adminCoursePage, email }) => [
            adminCoursePage.participantsCount(1),
            adminCoursePage.participantRow(email).locators.email,
        ],
    },
];

const expectVisible = (locators: Locator[]): Promise<void[]> =>
    Promise.all(locators.map((locator) => expect(locator).toBeVisible()));

test.describe("Cancelling a delete", () => {
    test.use({ signedInAs: seededUsers.admin });

    for (const row of cancelCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@admin-chapters"] },
            async ({
                page,
                createEnrolledCourse,
                registeredStudent,
                adminApi,
                adminCoursePage,
                adminChapterPage,
                apiRequests,
            }) => {
                const target =
                    await test.step("Create a course with a chapter, a quiz, a file and a participant", async () => {
                        const {
                            courseId,
                            chapters: [{ chapterId }],
                        } = await createEnrolledCourse({
                            title: chapterTitle,
                            exercises: [quizExercise],
                        });
                        await adminApi.attachments.uploadAttachment(
                            courseId,
                            textFile(fileName),
                        );
                        return {
                            adminCoursePage,
                            adminChapterPage,
                            courseId,
                            chapterId,
                            email: registeredStudent.email,
                        };
                    });

                await test.step("Open the admin page from the table", async () => {
                    await row.open(target);
                    await expectVisible(row.kept(target));
                });

                await test.step("Click the button from the table and dismiss the confirm", async () => {
                    const confirmText = await row.cancel(target);
                    expect(confirmText).toBe(row.confirmText(target));
                    expect(apiRequests).toEqual([]);
                    await expect(page).toHaveURL(row.path(target));
                });

                await test.step("Reload the page", async () => {
                    // Reloads the test's page, whichever of the two it shows
                    await adminCoursePage.reload();
                    await expectVisible(row.kept(target));
                });
            },
        );
    }
});
