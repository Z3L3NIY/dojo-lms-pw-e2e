// plan: specs/lesson.plan.md
import { createCourseData } from "@data";
import { expect, test } from "@fixtures";
import { rawHtml, rawHtmlMarkdown } from "./lesson.data";

test.describe("Course page content", () => {
    test(
        "[E2E-1223] Raw HTML in a course description is shown as text",
        { tag: ["@e2e", "@lesson"] },
        async ({ page, adminApi, cleanup, coursePage }) => {
            const courseId =
                await test.step("Create a published course with raw HTML in its description", async () => {
                    const id = await adminApi.courses.createCourse(
                        createCourseData({ description: rawHtmlMarkdown }),
                    );
                    cleanup.addCourse(id);
                    return id;
                });

            await test.step("Open the course page", async () => {
                await coursePage.openById(courseId);
                const { description } = coursePage.locators;
                await expect(description).toContainText(rawHtml.script);
                await expect(description).toContainText(rawHtml.image);
                await expect(description).toContainText(rawHtml.bold);
                await expect(
                    coursePage.locators.descriptionRawHtmlElements,
                ).toHaveCount(0);
                await expect(page).toHaveTitle("Dojo LMS Lite");
            });
        },
    );

    test(
        "[E2E-1224] A course without published chapters says that they are being prepared",
        { tag: ["@e2e", "@lesson"] },
        async ({ createCourse, coursePage }) => {
            const draftTitle = "Чернетка розділу";

            const { courseId } =
                await test.step("Create a course with a draft chapter", () =>
                    createCourse({ title: draftTitle, published: false }));

            await test.step("Open the course page", async () => {
                await coursePage.openById(courseId);
                await expect(
                    coursePage.locators.programmeHeading,
                ).toBeVisible();
                await expect(
                    coursePage.locators.noChaptersMessage,
                ).toBeVisible();
                await expect(coursePage.pageText(draftTitle)).toHaveCount(0);
            });
        },
    );
});
