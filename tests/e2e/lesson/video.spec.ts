// plan: specs/lesson.plan.md
import { expect, test } from "@fixtures";
import { lessonVideoUrl } from "./lesson.data";

test.describe("Video", () => {
    const directLinkCases = [
        {
            testId: "E2E-1217",
            title: "MP4 link gets a player",
            url: lessonVideoUrl,
        },
        {
            testId: "E2E-1218",
            title: "WebM link gets a player",
            url: "https://video.example.test/lesson.webm",
        },
        {
            testId: "E2E-1219",
            title: "Ogg link gets a player",
            url: "https://video.example.test/lesson.ogg",
        },
    ];

    for (const row of directLinkCases) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@e2e", "@lesson"] },
            async ({
                createEnrolledCourse,
                signedInStudent: _,
                stubVideoHost,
                lessonPage,
            }) => {
                const {
                    courseId,
                    chapters: [{ chapterId }],
                } =
                    await test.step("Create a course with a video and enrol the student", () =>
                        createEnrolledCourse({ video_url: row.url }));

                await test.step("Open the lesson and the tab `Відео`", async () => {
                    await stubVideoHost();
                    await lessonPage.openById(courseId, chapterId);
                    await lessonPage.openVideoTab();
                    const { videoPlayer, videoLink } = lessonPage.locators;
                    await expect(videoPlayer).toHaveAttribute("src", row.url);
                    await expect(videoPlayer).toHaveAttribute("controls", "");
                    await expect(videoLink).toHaveAttribute("href", row.url);
                    await expect(videoLink).toHaveAttribute("target", "_blank");
                });
            },
        );
    }

    test(
        "[E2E-1220] Another video link gets no player, only a link to a new tab",
        { tag: ["@e2e", "@lesson"] },
        async ({
            createEnrolledCourse,
            signedInStudent: _,
            stubVideoHost,
            lessonPage,
        }) => {
            const url = "https://video.example.test/watch?v=demo";

            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with a video and enrol the student", () =>
                    createEnrolledCourse({ video_url: url }));

            await test.step("Open the lesson and the tab `Відео`", async () => {
                await stubVideoHost();
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openVideoTab();
                const { videoPlayer, videoLink } = lessonPage.locators;
                await expect(videoLink).toHaveAttribute("href", url);
                await expect(videoLink).toHaveAttribute("target", "_blank");
                await expect(videoPlayer).toHaveCount(0);
            });
        },
    );

    // B4 in known-issues.md: the player check looks at the whole URL, not only its path
    test.fail(
        "[E2E-1227] A direct link with a `#` part gets a player",
        { tag: ["@e2e", "@lesson"] },
        async ({
            createEnrolledCourse,
            signedInStudent: _,
            stubVideoHost,
            lessonPage,
        }) => {
            const url = "https://video.example.test/a.mp4#t=5";

            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with a video and enrol the student", () =>
                    createEnrolledCourse({ video_url: url }));

            await test.step("Open the lesson and the tab `Відео`", async () => {
                await stubVideoHost();
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openVideoTab();
                const { videoPlayer, videoLink } = lessonPage.locators;
                await expect(videoLink).toHaveAttribute("href", url);
                await expect(videoLink).toHaveAttribute("target", "_blank");
                await expect(videoPlayer).toHaveAttribute("src", url);
                await expect(videoPlayer).toHaveAttribute("controls", "");
            });
        },
    );

    // B4 in known-issues.md: the player check looks at the whole URL, not only its path
    test.fail(
        "[E2E-1228] A page link with a file name in the query gets no player",
        { tag: ["@e2e", "@lesson"] },
        async ({
            createEnrolledCourse,
            signedInStudent: _,
            stubVideoHost,
            lessonPage,
        }) => {
            const url = "https://video.example.test/watch?file=a.mp4";

            const {
                courseId,
                chapters: [{ chapterId }],
            } =
                await test.step("Create a course with a video and enrol the student", () =>
                    createEnrolledCourse({ video_url: url }));

            await test.step("Open the lesson and the tab `Відео`", async () => {
                await stubVideoHost();
                await lessonPage.openById(courseId, chapterId);
                await lessonPage.openVideoTab();
                const { videoPlayer, videoLink } = lessonPage.locators;
                await expect(videoLink).toHaveAttribute("href", url);
                await expect(videoLink).toHaveAttribute("target", "_blank");
                await expect(videoPlayer).toHaveCount(0);
            });
        },
    );
});
