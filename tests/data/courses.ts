import type { CourseData } from "@api";

/** A published course with a unique title. All fields are set, so it can also be used for updates. */
export const createCourseData = (
    overrides: Partial<CourseData> = {},
): Required<CourseData> => ({
    title: `QA Course ${crypto.randomUUID()}`,
    description: "Created by an automated test",
    category: "",
    published: true,
    ...overrides,
});

/** A category that no other test uses. */
export const createCategory = (): string => `cat-${crypto.randomUUID()}`;

/** The seeded demo course. Read-only: only a new student may enrol in it. */
export const demoCourse = {
    id: "demo-playwright",
    title: "Перші кроки в автоматизації",
    firstChapterTitle: "Тестування та перша перевірка",
};
