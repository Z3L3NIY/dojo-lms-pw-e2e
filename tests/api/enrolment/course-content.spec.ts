// plan: specs/enrolment.plan.md
import type { ChapterController, CourseController } from "@api";
import { createCourseData } from "@data";
import { expect, test } from "@fixtures";

const firstChapter = "Перший розділ";
const secondChapter = "Другий розділ";
const draftChapter = "Чернетка розділу";
const firstNotes = "SECRET-NOTES-1";
const firstHomework = "SECRET-HOMEWORK-1";
const firstVideoUrl = "https://example.com/secret-video-1";
const secondNotes = "SECRET-NOTES-2";
const draftNotes = "SECRET-DRAFT-NOTES";

/** What no response about the public course may contain. */
const privateTexts = [
    firstNotes,
    firstHomework,
    firstVideoUrl,
    secondNotes,
    draftNotes,
    draftChapter,
];

/** The setup of both tables: a draft chapter, then two published ones, all with private texts. */
async function createCourseWithPrivateContent(
    api: { courses: CourseController; chapters: ChapterController },
    cleanup: { addCourse: (courseId: string) => void },
) {
    const course = createCourseData();
    const courseId = await api.courses.createCourse(course);
    cleanup.addCourse(courseId);
    await api.chapters.createChapter(courseId, {
        title: draftChapter,
        notes: draftNotes,
        published: false,
    });
    const firstChapterId = await api.chapters.createChapter(courseId, {
        title: firstChapter,
        notes: firstNotes,
        video_url: firstVideoUrl,
        homework: firstHomework,
        published: true,
    });
    const secondChapterId = await api.chapters.createChapter(courseId, {
        title: secondChapter,
        notes: secondNotes,
        published: true,
    });
    return {
        courseId,
        title: course.title,
        firstChapterId,
        secondChapterId,
    };
}

test.describe("Public course responses", () => {
    const detailsCases = [
        {
            testId: "API-0601",
            title: "Guest gets no lesson content from the course API",
            sender: "guestApi",
        },
        {
            testId: "API-0602",
            title: "Unenrolled student gets no lesson content in the API",
            sender: "studentApi",
        },
    ] as const;

    for (const row of detailsCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@enrolment"] },
            async ({ adminApi, guestApi, studentApi, cleanup }) => {
                const senders = { guestApi, studentApi };

                const course =
                    await test.step("Create a published course with private lesson content", () =>
                        createCourseWithPrivateContent(adminApi, cleanup));

                await test.step("Send `GET /api/courses/<courseId>`", async () => {
                    const response = await senders[
                        row.sender
                    ].courses.getCourseRequest(course.courseId);
                    expect(response.status()).toBe(200);
                    const body = await response.json();
                    expect(body.course.title).toBe(course.title);
                    expect(body.enrolled).toBe(false);
                    expect(body.chapters).toStrictEqual([
                        { id: course.firstChapterId, title: firstChapter },
                        { id: course.secondChapterId, title: secondChapter },
                    ]);
                    const text = await response.text();
                    expect(
                        privateTexts.filter((secret) => text.includes(secret)),
                    ).toEqual([]);
                });
            },
        );
    }

    const pageCases = [
        {
            testId: "API-0603",
            title: "Guest's course page holds no lesson content",
            sender: "guestApi",
        },
        {
            testId: "API-0604",
            title: "Unenrolled student's page holds no lesson content",
            sender: "studentApi",
        },
    ] as const;

    for (const row of pageCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@enrolment"] },
            async ({ adminApi, guestApi, studentApi, cleanup }) => {
                const senders = { guestApi, studentApi };

                const course =
                    await test.step("Create a published course with private lesson content", () =>
                        createCourseWithPrivateContent(adminApi, cleanup));

                await test.step("Request the page `GET /courses/<courseId>`", async () => {
                    const response = await senders[
                        row.sender
                    ].courses.getCoursePageHtmlRequest(course.courseId);
                    expect(response.status()).toBe(200);
                    const html = await response.text();
                    expect(html).toContain(firstChapter);
                    expect(html).toContain(secondChapter);
                    expect(
                        privateTexts.filter((secret) => html.includes(secret)),
                    ).toEqual([]);
                });
            },
        );
    }
});
