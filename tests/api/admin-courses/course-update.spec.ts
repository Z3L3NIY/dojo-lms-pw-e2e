// plan: specs/admin-courses.plan.md
import { createCategory, createCourseData, messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Replacing a course with PATCH", () => {
    test(
        "[API-0501] A PATCH with only the title resets the other fields and unpublishes the course",
        { tag: ["@api", "@admin-courses"] },
        async ({ createCustomCourse, adminApi, guestApi }) => {
            const { courseId, data } =
                await test.step("Create a published course", () =>
                    createCustomCourse({ category: createCategory() }));

            const { title } = createCourseData();

            await test.step("Read `GET /api/admin/courses/<courseId>` as the admin", async () => {
                const response =
                    await adminApi.courses.getAdminCourseRequest(courseId);
                expect(response.status()).toBe(200);
                expect((await response.json()).course).toMatchObject({
                    description: data.description,
                    category: data.category,
                    published: 1,
                });
            });

            await test.step('As the admin, send `PATCH /api/courses/<courseId>` with `{"title":"<new unique title>"}`', async () => {
                const response = await adminApi.courses.updateCourseRequest(
                    courseId,
                    { title },
                );
                expect(response.status()).toBe(200);
                expect(await response.json()).toEqual({ id: courseId });
            });

            await test.step("Read `GET /api/admin/courses/<courseId>`", async () => {
                const response =
                    await adminApi.courses.getAdminCourseRequest(courseId);
                expect(response.status()).toBe(200);
                expect((await response.json()).course).toMatchObject({
                    title,
                    description: "",
                    category: "",
                    published: 0,
                });
            });

            await test.step("Send `GET /api/courses/<courseId>`", async () => {
                const response =
                    await guestApi.courses.getCourseRequest(courseId);
                expect(response.status()).toBe(404);
                expect(await response.json()).toEqual({
                    error: messages.courseNotFound,
                });
            });
        },
    );
});
