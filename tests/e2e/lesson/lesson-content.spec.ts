// plan: specs/lesson.plan.md
import { messages, yesNoQuiz } from "@data";
import { expect, test } from "@fixtures";
import type { LessonPage } from "@pages";
import { rawHtml, rawHtmlMarkdown } from "./lesson.data";

test.describe("Lesson content", () => {
    test(
        "[E2E-1201] Student reads notes formatted from Markdown",
        { tag: ["@e2e", "@lesson"] },
        async ({ createEnrolledCourse, signedInStudent: _, lessonPage }) => {
            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with Markdown notes and enrol the student", () =>
                    createEnrolledCourse({
                        notes: [
                            "## Підзаголовок",
                            "- перший пункт\n- другий пункт",
                            "**Важливо:** тест.",
                            "[Документація](https://playwright.dev)",
                            "Команда `npm test`.",
                            "| Дія | Клавіша |\n| --- | --- |\n| Вперед | Tab |",
                        ].join("\n\n"),
                    }));

            await test.step("Open the lesson", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(lessonPage.locators.notesTab).toHaveAttribute(
                    "aria-selected",
                    "true",
                );
                await expect(lessonPage.locators.notesHeadings).toHaveText(
                    "Підзаголовок",
                );
                await expect(lessonPage.locators.notesListItems).toHaveText([
                    "перший пункт",
                    "другий пункт",
                ]);
                await expect(lessonPage.locators.notesBoldText).toHaveText(
                    "Важливо:",
                );
                await expect(
                    lessonPage.noteLink("Документація"),
                ).toHaveAttribute("href", "https://playwright.dev");
                await expect(lessonPage.locators.notesCode).toHaveText(
                    "npm test",
                );
                await expect(lessonPage.locators.notesTable).toBeVisible();
                await expect(lessonPage.locators.notesColumnHeaders).toHaveText(
                    ["Дія", "Клавіша"],
                );
                await expect(lessonPage.locators.notesCells).toHaveText([
                    "Вперед",
                    "Tab",
                ]);
                await expect(lessonPage.locators.notesPanel).not.toContainText(
                    /##|\*\*|\||`/,
                );
            });
        },
    );

    const rawHtmlCases = [
        {
            testId: "E2E-1202",
            title: "Raw HTML in notes is shown as text",
            tab: "Конспект",
            openTab: (lessonPage: LessonPage) => lessonPage.openNotesTab(),
            place: (lessonPage: LessonPage) => lessonPage.locators.notesPanel,
            rawElements: (lessonPage: LessonPage) =>
                lessonPage.locators.notesRawHtmlElements,
        },
        {
            testId: "E2E-1203",
            title: "Raw HTML in a homework task is shown as text",
            tab: "ДЗ",
            openTab: (lessonPage: LessonPage) => lessonPage.openHomeworkTab(),
            place: (lessonPage: LessonPage) =>
                lessonPage.locators.homeworkPanel,
            rawElements: (lessonPage: LessonPage) =>
                lessonPage.locators.homeworkRawHtmlElements,
        },
        {
            testId: "E2E-1204",
            title: "Raw HTML in an exercise prompt is shown as text",
            tab: "Вправи",
            openTab: (lessonPage: LessonPage) => lessonPage.openExercisesTab(),
            place: (lessonPage: LessonPage) =>
                lessonPage.exerciseCard(yesNoQuiz.title).locators.root,
            rawElements: (lessonPage: LessonPage) =>
                lessonPage.exerciseCard(yesNoQuiz.title).locators
                    .rawHtmlElements,
        },
    ];

    for (const row of rawHtmlCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@lesson"] },
            async ({
                page,
                createEnrolledCourse,
                signedInStudent: _,
                lessonPage,
            }) => {
                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a course with raw HTML in the chapter and enrol the student", () =>
                        createEnrolledCourse({
                            notes: rawHtmlMarkdown,
                            homework: rawHtmlMarkdown,
                            exercises: [
                                { ...yesNoQuiz, prompt: rawHtmlMarkdown },
                            ],
                        }));

                await test.step(`Open the lesson and the tab \`${row.tab}\``, async () => {
                    await lessonPage.openById(courseId, chapterId);
                    await row.openTab(lessonPage);
                    const place = row.place(lessonPage);
                    await expect(place).toContainText(rawHtml.script);
                    await expect(place).toContainText(rawHtml.image);
                    await expect(place).toContainText(rawHtml.bold);
                    await expect(row.rawElements(lessonPage)).toHaveCount(0);
                    await expect(page).toHaveTitle("Dojo LMS Lite");
                });
            },
        );
    }

    test(
        "[E2E-1205] A chapter without notes says that they are being prepared",
        { tag: ["@e2e", "@lesson"] },
        async ({ createEnrolledCourse, signedInStudent: _, lessonPage }) => {
            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with an empty chapter and enrol the student", () =>
                    createEnrolledCourse({}));

            await test.step("Open the lesson", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(
                    lessonPage.noteText(messages.notesBeingPrepared),
                ).toBeVisible();
                await expect(
                    lessonPage.locators.markAsReadButton,
                ).toBeVisible();
            });
        },
    );

    test(
        "[E2E-1225] A `javascript:` link in notes never runs",
        { tag: ["@e2e", "@lesson"] },
        async ({
            page,
            createEnrolledCourse,
            signedInStudent: _,
            lessonPage,
        }) => {
            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with a `javascript:` link and enrol the student", () =>
                    createEnrolledCourse({
                        notes: "[Посилання](javascript:void(document.title='XSS'))",
                    }));

            await test.step("Open the lesson", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(lessonPage.noteLink("Посилання")).toBeVisible();
                await expect(
                    lessonPage.noteLink("Посилання"),
                ).not.toHaveAttribute("href", /javascript:/i);
            });

            await test.step("Click `Посилання`", async () => {
                await lessonPage.followNoteLink("Посилання");
                await expect(page).toHaveURL(`/learn/${courseId}/${chapterId}`);
                await expect(page).toHaveTitle("Dojo LMS Lite");
            });
        },
    );

    // B5 in known-issues.md: notes of only whitespace leave the tab `Конспект` empty
    test.fail(
        "[E2E-1226] Blank notes count as no notes",
        { tag: ["@e2e", "@lesson"] },
        async ({ createEnrolledCourse, signedInStudent: _, lessonPage }) => {
            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with blank notes and enrol the student", () =>
                    createEnrolledCourse({ notes: " \n\t " }));

            await test.step("Open the lesson", async () => {
                await lessonPage.openById(courseId, chapterId);
                await expect(
                    lessonPage.locators.markAsReadButton,
                ).toBeVisible();
                await expect(
                    lessonPage.noteText(messages.notesBeingPrepared),
                ).toBeVisible();
            });
        },
    );
});
