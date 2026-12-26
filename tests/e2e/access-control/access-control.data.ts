import { createCourseData } from "@data";
import type { Api, Cleanup } from "@fixtures";

export const chapterTitle = "Перший розділ";

/** A course with one chapter, both published unless said otherwise. */
export async function createCourseWithChapter(
    adminApi: Api,
    cleanup: Cleanup,
    { publishedCourse = true, publishedChapter = true } = {},
): Promise<{ courseId: string; chapterId: string }> {
    const courseId = await adminApi.courses.createCourse(
        createCourseData({ published: publishedCourse }),
    );
    cleanup.addCourse(courseId);
    const chapterId = await adminApi.chapters.createChapter(courseId, {
        title: chapterTitle,
        published: publishedChapter,
    });
    return { courseId, chapterId };
}
