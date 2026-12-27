// plan: specs/interface.plan.md
import type { Locator, Page } from "@playwright/test";
import {
    createCourseData,
    messages,
    namedQuiz,
    quizExercise,
    seededUsers,
    textFile,
} from "@data";
import {
    expect,
    test,
    type Cleanup,
    type CreateCourseWithWork,
    type PageObjects,
    type RegisteredStudent,
} from "@fixtures";
import { abortedRequest, answerText, taskText } from "./interface.data";

/** The course that every test creates, with its participant, their homework and another student. */
type Setup = PageObjects & {
    page: Page;
    cleanup: Cleanup;
    courseId: string;
    title: string;
    /** `Перший`, with homework and two quizzes. */
    firstChapterId: string;
    quizId: string;
    /** `Другий`. */
    secondChapterId: string;
    fileId: string;
    submissionId: string;
    participant: RegisteredStudent;
    /** A registered student who isn't enrolled. */
    otherEmail: string;
};

type AdminAction = {
    open: () => Promise<void>;
    button: Locator;
    errorMessage: Locator;
    click: () => Promise<void>;
};

type FormAction = AdminAction & {
    enterInput: () => Promise<void>;
    expectInput: () => Promise<void>;
    retry: () => Promise<void>;
    expectResult: () => Promise<void>;
};

type DeleteAction = AdminAction & {
    expectItem: () => Promise<void>;
    expectResult: () => Promise<void>;
};

type ReorderAction = AdminAction & {
    expectOrder: (titles: string[]) => Promise<void>;
};

const coursePath = ({ courseId }: Setup) => `/api/courses/${courseId}`;

const firstChapterPath = (setup: Setup) =>
    `${coursePath(setup)}/chapters/${setup.firstChapterId}`;

const openCoursePage = ({ adminCoursePage, courseId }: Setup) =>
    adminCoursePage.openById(courseId);

const openFirstChapter = (setup: Setup) =>
    setup.adminChapterPage.openById(setup.courseId, setup.firstChapterId);

const formCases = [
    {
        testId: "E2E-1909",
        title: "New course form keeps the input on a network error",
        method: "POST" as const,
        request: () => "/api/courses",
        action: (setup: Setup): FormAction => {
            const { adminCoursesPage, adminCoursePage, cleanup, page } = setup;
            const course = createCourseData();
            const form = adminCoursesPage.newCourseForm;
            let createdId: string | undefined;
            return {
                open: () => adminCoursesPage.open(),
                enterInput: () => form.fill({ title: course.title }),
                button: form.locators.createButton,
                errorMessage: form.locators.errorMessage,
                click: () => form.clickCreate(),
                expectInput: () =>
                    expect(form.locators.titleInput).toHaveValue(course.title),
                retry: async () => {
                    createdId = await adminCoursesPage.getCourseIdAfter(() =>
                        form.clickCreate(),
                    );
                    cleanup.addCourse(createdId);
                },
                expectResult: async () => {
                    await expect(page).toHaveURL(`/admin/courses/${createdId}`);
                    await expect(adminCoursePage.locators.heading).toHaveText(
                        course.title,
                    );
                },
            };
        },
    },
    {
        testId: "E2E-1910",
        title: "Chapter form keeps the input on a network error",
        method: "PATCH" as const,
        request: firstChapterPath,
        action: (setup: Setup): FormAction => {
            const form = setup.adminChapterPage.chapterForm;
            const notes = "Новий конспект";
            return {
                open: () => openFirstChapter(setup),
                enterInput: () => form.fill({ notes }),
                button: form.locators.saveButton,
                errorMessage: form.locators.errorMessage,
                click: () => form.save(),
                expectInput: () =>
                    expect(form.locators.notesInput).toHaveValue(notes),
                retry: () => form.save(),
                expectResult: () =>
                    expect(form.locators.savedStatus).toHaveText("Збережено"),
            };
        },
    },
    {
        testId: "E2E-1911",
        title: "New exercise form keeps the input on a network error",
        method: "POST" as const,
        request: (setup: Setup) => `${firstChapterPath(setup)}/exercises`,
        action: (setup: Setup): FormAction => {
            const { adminChapterPage } = setup;
            const editor = adminChapterPage.newExercise;
            const input = { title: "Третя", prompt: "Умова" };
            return {
                open: () => openFirstChapter(setup),
                enterInput: async () => {
                    await editor.expand();
                    await editor.fill(input);
                },
                button: editor.locators.addButton,
                errorMessage: editor.locators.errorMessage,
                click: () => editor.add(),
                expectInput: async () => {
                    await expect(editor.locators.titleInput).toHaveValue(
                        input.title,
                    );
                    await expect(editor.locators.promptInput).toHaveValue(
                        input.prompt,
                    );
                },
                retry: () => editor.add(),
                expectResult: () =>
                    expect(adminChapterPage.exercisesHeading(3)).toBeVisible(),
            };
        },
    },
    {
        testId: "E2E-1912",
        title: "Homework review keeps the input on a network error",
        method: "PATCH" as const,
        request: (setup: Setup) =>
            `${coursePath(setup)}/reviews/${setup.submissionId}`,
        action: (setup: Setup): FormAction => {
            const { name } = setup.participant;
            const review = setup.adminCoursePage.homeworkReview(name, "Перший");
            return {
                open: () => openCoursePage(setup),
                enterInput: async () => {
                    await review.expand();
                    await review.chooseDecision("Зараховано");
                    await review.enterComment("Добре");
                },
                button: review.locators.saveButton,
                errorMessage: review.locators.errorMessage,
                click: () => review.clickSave(),
                expectInput: async () => {
                    await expect(review.locators.selectedDecision).toHaveText(
                        "Зараховано",
                    );
                    await expect(review.locators.commentInput).toHaveValue(
                        "Добре",
                    );
                },
                retry: () => review.clickSave(),
                expectResult: async () => {
                    await expect(review.locators.savedStatus).toHaveText(
                        "Збережено",
                    );
                    await expect(review.locators.summary).toHaveText(
                        `${name} · Перший · Зараховано`,
                    );
                },
            };
        },
    },
    {
        testId: "E2E-1913",
        title: "Upload form keeps the file on a network error",
        method: "POST" as const,
        request: (setup: Setup) => `${coursePath(setup)}/attachments`,
        action: (setup: Setup): FormAction => {
            const { adminCoursePage } = setup;
            const { fileInput } = adminCoursePage.locators;
            const fileName = "second.txt";
            return {
                open: () => openCoursePage(setup),
                enterInput: () =>
                    adminCoursePage.chooseFile(textFile(fileName)),
                button: adminCoursePage.locators.addFileButton,
                errorMessage: adminCoursePage.locators.fileError,
                click: () => adminCoursePage.clickAddFile(),
                // The browser gives a chosen file a made-up path
                expectInput: () =>
                    expect(fileInput).toHaveValue(/second\.txt$/),
                retry: () => adminCoursePage.clickAddFile(),
                expectResult: async () => {
                    await expect(
                        adminCoursePage.fileLink(fileName),
                    ).toBeVisible();
                    await expect(fileInput).toHaveValue("");
                },
            };
        },
    },
    {
        testId: "E2E-1914",
        title: "Course settings keep the input on a network error",
        method: "PATCH" as const,
        request: coursePath,
        action: (setup: Setup): FormAction => {
            const form = setup.adminCoursePage.settingsForm;
            const description = "Новий опис";
            return {
                open: () => openCoursePage(setup),
                enterInput: () => form.fill({ description }),
                button: form.locators.saveButton,
                errorMessage: form.locators.errorMessage,
                click: () => form.save(),
                expectInput: () =>
                    expect(form.locators.descriptionInput).toHaveValue(
                        description,
                    ),
                retry: () => form.save(),
                expectResult: () =>
                    expect(form.locators.savedStatus).toHaveText("Збережено"),
            };
        },
    },
    {
        testId: "E2E-1915",
        title: "New chapter form keeps the input on a network error",
        method: "POST" as const,
        request: (setup: Setup) => `${coursePath(setup)}/chapters`,
        action: (setup: Setup): FormAction => {
            const { adminCoursePage, adminChapterPage, courseId, page } = setup;
            const form = adminCoursePage.newChapterForm;
            const title = "Третій";
            return {
                open: () => openCoursePage(setup),
                enterInput: async () => {
                    await adminCoursePage.openNewChapter();
                    await form.fill({ title });
                },
                button: form.locators.createButton,
                errorMessage: form.locators.errorMessage,
                click: () => form.clickCreate(),
                expectInput: () =>
                    expect(form.locators.titleInput).toHaveValue(title),
                retry: () => form.clickCreate(),
                expectResult: async () => {
                    await expect(page).toHaveURL(
                        new RegExp(
                            `/admin/courses/${courseId}/chapters/[^/]+$`,
                        ),
                    );
                    await expect(
                        adminChapterPage.chapterHeading(title),
                    ).toBeVisible();
                },
            };
        },
    },
    {
        testId: "E2E-1916",
        title: "Exercise editor keeps the input on a network error",
        method: "PATCH" as const,
        request: (setup: Setup) =>
            `${firstChapterPath(setup)}/exercises/${setup.quizId}`,
        action: (setup: Setup): FormAction => {
            const { adminChapterPage } = setup;
            const editor = adminChapterPage.exerciseEditor("Квіз", "Тест");
            const title = "Квіз 2";
            // The same block once it's saved: its summary has the new title
            const savedEditor = adminChapterPage.exerciseEditor(title, "Тест");
            return {
                open: () => openFirstChapter(setup),
                enterInput: async () => {
                    await editor.expand();
                    await editor.fill({ title });
                },
                button: editor.locators.saveButton,
                errorMessage: editor.locators.errorMessage,
                click: () => editor.save(),
                expectInput: () =>
                    expect(editor.locators.titleInput).toHaveValue(title),
                retry: () => editor.save(),
                expectResult: async () => {
                    await expect(savedEditor.locators.savedStatus).toHaveText(
                        "Збережено",
                    );
                    await expect(savedEditor.locators.summary).toHaveText(
                        "Квіз 2 · Тест",
                    );
                },
            };
        },
    },
    {
        testId: "E2E-1917",
        title: "Participant form keeps the e-mail on a network error",
        method: "POST" as const,
        request: (setup: Setup) => `${coursePath(setup)}/students`,
        action: (setup: Setup): FormAction => {
            const { adminCoursePage, otherEmail } = setup;
            const { locators } = adminCoursePage;
            return {
                open: () => openCoursePage(setup),
                enterInput: () => adminCoursePage.enterStudentEmail(otherEmail),
                button: locators.addStudentButton,
                errorMessage: locators.participantError,
                click: () => adminCoursePage.clickAddStudent(),
                expectInput: () =>
                    expect(locators.studentEmailInput).toHaveValue(otherEmail),
                retry: () => adminCoursePage.clickAddStudent(),
                expectResult: async () => {
                    await expect(
                        adminCoursePage.participantsCount(2),
                    ).toBeVisible();
                    await expect(locators.participantSavedStatus).toHaveText(
                        "Збережено",
                    );
                },
            };
        },
    },
];

const deleteCases = [
    {
        testId: "E2E-1918",
        title: "Course delete can be repeated on a network error",
        request: coursePath,
        action: (setup: Setup): DeleteAction => {
            const { adminCoursePage, adminCoursesPage, page } = setup;
            const { locators } = adminCoursePage;
            return {
                open: () => openCoursePage(setup),
                expectItem: () =>
                    expect(locators.heading).toHaveText(setup.title),
                button: locators.deleteCourseButton,
                errorMessage: locators.deleteCourseError,
                click: () => adminCoursePage.attemptDeleteCourse(),
                expectResult: async () => {
                    await expect(page).toHaveURL("/admin/courses");
                    await expect(
                        adminCoursesPage.locators.listHeading,
                    ).toBeVisible();
                    await expect(
                        adminCoursesPage.courseLink(setup.title),
                    ).toBeHidden();
                },
            };
        },
    },
    {
        testId: "E2E-1919",
        title: "Chapter delete can be repeated on a network error",
        request: (setup: Setup) =>
            `${coursePath(setup)}/chapters/${setup.secondChapterId}`,
        action: (setup: Setup): DeleteAction => {
            const { adminChapterPage, adminCoursePage, courseId, page } = setup;
            const { locators } = adminChapterPage;
            return {
                open: () =>
                    adminChapterPage.openById(courseId, setup.secondChapterId),
                expectItem: () =>
                    expect(
                        adminChapterPage.chapterHeading("Другий"),
                    ).toBeVisible(),
                button: locators.deleteChapterButton,
                errorMessage: locators.deleteChapterError,
                click: () => adminChapterPage.attemptDeleteChapter(),
                expectResult: async () => {
                    await expect(page).toHaveURL(`/admin/courses/${courseId}`);
                    await expect(
                        adminCoursePage.chapterList.locators.titles,
                    ).toHaveText(["1. Перший"]);
                },
            };
        },
    },
    {
        testId: "E2E-1920",
        title: "Exercise delete can be repeated on a network error",
        request: (setup: Setup) =>
            `${firstChapterPath(setup)}/exercises/${setup.quizId}`,
        action: (setup: Setup): DeleteAction => {
            const { adminChapterPage } = setup;
            const editor = adminChapterPage.exerciseEditor("Квіз", "Тест");
            return {
                open: async () => {
                    await openFirstChapter(setup);
                    await editor.expand();
                },
                expectItem: () =>
                    expect(adminChapterPage.exercisesHeading(2)).toBeVisible(),
                button: editor.locators.deleteButton,
                errorMessage: editor.locators.errorMessage,
                click: () => editor.attemptDelete(),
                expectResult: () =>
                    expect(adminChapterPage.exercisesHeading(1)).toBeVisible(),
            };
        },
    },
    {
        testId: "E2E-1921",
        title: "File delete can be repeated on a network error",
        request: (setup: Setup) =>
            `${coursePath(setup)}/attachments/${setup.fileId}`,
        action: (setup: Setup): DeleteAction => {
            const { adminCoursePage } = setup;
            const file = adminCoursePage.fileLink("notes.txt");
            return {
                open: () => openCoursePage(setup),
                expectItem: () => expect(file).toBeVisible(),
                button: adminCoursePage.locators.deleteFileButtons,
                errorMessage: adminCoursePage.locators.fileDeleteError,
                click: () => adminCoursePage.attemptDeleteFile(),
                expectResult: () => expect(file).toBeHidden(),
            };
        },
    },
    {
        testId: "E2E-1922",
        title: "Revoking can be repeated on a network error",
        request: (setup: Setup) => `${coursePath(setup)}/students`,
        action: (setup: Setup): DeleteAction => {
            const { adminCoursePage, participant } = setup;
            const row = adminCoursePage.participantRow(participant.email);
            return {
                open: () => openCoursePage(setup),
                expectItem: () =>
                    expect(adminCoursePage.participantsCount(1)).toBeVisible(),
                button: row.locators.revokeAccessButton,
                errorMessage: row.locators.errorMessage,
                click: () => adminCoursePage.attemptRevokeAccess(),
                expectResult: () =>
                    expect(adminCoursePage.participantsCount(0)).toBeVisible(),
            };
        },
    },
];

const reorderCases = [
    {
        testId: "E2E-1923",
        title: "Chapter reorder can be repeated on a network error",
        request: (setup: Setup) => `${coursePath(setup)}/chapters/reorder`,
        firstOrder: ["1. Перший", "2. Другий"],
        newOrder: ["1. Другий", "2. Перший"],
        action: (setup: Setup): ReorderAction => {
            const list = setup.adminCoursePage.chapterList;
            return {
                open: () => openCoursePage(setup),
                button: list.downButton("Перший"),
                errorMessage: list.locators.errorMessage,
                click: () => list.moveDown("Перший"),
                expectOrder: (titles) =>
                    expect(list.locators.titles).toHaveText(titles),
            };
        },
    },
    {
        testId: "E2E-1924",
        title: "Exercise reorder can be repeated on a network error",
        request: (setup: Setup) =>
            `${firstChapterPath(setup)}/exercises/reorder`,
        firstOrder: ["1. Квіз", "2. Друга вправа"],
        newOrder: ["1. Друга вправа", "2. Квіз"],
        action: (setup: Setup): ReorderAction => {
            const list = setup.adminChapterPage.exerciseList;
            return {
                open: () => openFirstChapter(setup),
                button: list.downButton("Квіз"),
                errorMessage: list.locators.errorMessage,
                click: () => list.moveDown("Квіз"),
                expectOrder: (titles) =>
                    expect(list.locators.titles).toHaveText(titles),
            };
        },
    },
];

type SetupFixtures = {
    createCourseWithWork: CreateCourseWithWork;
    registeredStudent: RegisteredStudent;
    signUpAnotherStudent: () => Promise<{ email: string }>;
    cleanup: Cleanup;
    page: Page;
};

const stepTitle =
    "Create a course with two chapters, a file and homework, and another student";

/** What every test needs: the course, its participant and another student. */
async function prepare(
    pageObjects: PageObjects,
    {
        createCourseWithWork,
        registeredStudent,
        signUpAnotherStudent,
        cleanup,
        page,
    }: SetupFixtures,
): Promise<Setup> {
    const course = await createCourseWithWork(
        answerText,
        {
            title: "Перший",
            homework: taskText,
            exercises: [quizExercise, namedQuiz("Друга вправа")],
        },
        { title: "Другий" },
    );
    const [first, second] = course.chapters;
    const [quizId = ""] = first.exercises.map(({ id }) => id);
    const other = await signUpAnotherStudent();
    return {
        ...pageObjects,
        page,
        cleanup,
        courseId: course.courseId,
        title: course.title,
        firstChapterId: first.chapterId,
        quizId,
        secondChapterId: second.chapterId,
        fileId: course.fileId,
        submissionId: course.submissionId,
        participant: registeredStudent,
        otherEmail: other.email,
    };
}

test.describe("No response in the admin forms", () => {
    test.use({
        signedInAs: seededUsers.admin,
        ignoredConsoleErrors: [
            [abortedRequest(/\/api\/courses/)],
            { scope: "test" },
        ],
    });

    for (const row of formCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({
                createCourseWithWork,
                registeredStudent,
                signUpAnotherStudent,
                pageObjects,
                cleanup,
                abortRequests,
                page,
            }) => {
                const setup = await test.step(stepTitle, () =>
                    prepare(pageObjects, {
                        createCourseWithWork,
                        registeredStudent,
                        signUpAnotherStudent,
                        cleanup,
                        page,
                    }),
                );

                const action = row.action(setup);

                await test.step("Open the page and do the input", async () => {
                    await action.open();
                    await action.enterInput();
                });

                const aborted =
                    await test.step("Make the request get no response, and click the button", async () => {
                        const requests = await abortRequests(
                            row.method,
                            row.request(setup),
                        );
                        await action.click();
                        await expect(action.errorMessage).toHaveText(
                            messages.networkError,
                        );
                        await expect(action.button).toBeEnabled();
                        await action.expectInput();
                        return requests;
                    });

                await test.step("Restore the network and click the button again", async () => {
                    aborted.restore();
                    await action.retry();
                    await action.expectResult();
                });
            },
        );
    }

    for (const row of deleteCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({
                createCourseWithWork,
                registeredStudent,
                signUpAnotherStudent,
                pageObjects,
                cleanup,
                abortRequests,
                page,
            }) => {
                const setup = await test.step(stepTitle, () =>
                    prepare(pageObjects, {
                        createCourseWithWork,
                        registeredStudent,
                        signUpAnotherStudent,
                        cleanup,
                        page,
                    }),
                );

                const action = row.action(setup);

                await test.step("Open the page", async () => {
                    await action.open();
                    await action.expectItem();
                });

                const aborted =
                    await test.step("Make the request get no response, click the button and accept the confirm", async () => {
                        const requests = await abortRequests(
                            "DELETE",
                            row.request(setup),
                        );
                        await action.click();
                        await expect(action.errorMessage).toHaveText(
                            messages.networkError,
                        );
                        await expect(action.button).toBeEnabled();
                        await action.expectItem();
                        return requests;
                    });

                await test.step("Restore the network, click the button again and accept the confirm", async () => {
                    aborted.restore();
                    await action.click();
                    await action.expectResult();
                });
            },
        );
    }

    for (const row of reorderCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@interface"] },
            async ({
                createCourseWithWork,
                registeredStudent,
                signUpAnotherStudent,
                pageObjects,
                cleanup,
                abortRequests,
                page,
            }) => {
                const setup = await test.step(stepTitle, () =>
                    prepare(pageObjects, {
                        createCourseWithWork,
                        registeredStudent,
                        signUpAnotherStudent,
                        cleanup,
                        page,
                    }),
                );

                const action = row.action(setup);

                await test.step("Open the page", async () => {
                    await action.open();
                    await action.expectOrder(row.firstOrder);
                });

                const aborted =
                    await test.step("Make the request get no response, and click the button", async () => {
                        const requests = await abortRequests(
                            "POST",
                            row.request(setup),
                        );
                        await action.click();
                        await expect(action.errorMessage).toHaveText(
                            messages.networkError,
                        );
                        await expect(action.button).toBeEnabled();
                        await action.expectOrder(row.firstOrder);
                        return requests;
                    });

                await test.step("Restore the network and click the button again", async () => {
                    aborted.restore();
                    await action.click();
                    await action.expectOrder(row.newOrder);
                });
            },
        );
    }
});
