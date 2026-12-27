// plan: specs/interface.plan.md
import { yesNoQuiz } from "@data";
import { expect, test } from "@fixtures";
import { phoneViewport } from "./interface.data";

test.describe("The student's main flow at phone width", () => {
    test.use({ viewport: phoneViewport });

    test(
        "[E2E-1942] A new student completes a course on a phone",
        { tag: ["@e2e", "@interface"] },
        async ({
            createCourse,
            unregisteredStudent,
            cleanup,
            signUpPage,
            coursesPage,
            coursePage,
            lessonPage,
            dashboardPage,
            page,
        }) => {
            const { title } =
                await test.step("Create a course with a quiz", () =>
                    createCourse({ exercises: [yesNoQuiz] }));

            const quiz = lessonPage.exerciseCard(yesNoQuiz.title);
            const courseCard = dashboardPage.courseCard(title);

            await test.step("Open `/sign-up` and sign up", async () => {
                await signUpPage.open();
                cleanup.addUser(await signUpPage.signUp(unregisteredStudent));
                await expect(page).toHaveURL("/dashboard");
                await expect(dashboardPage.locators.heading).toBeVisible();
                await expect
                    .poll(() => dashboardPage.horizontalOverflow())
                    .toBeLessThanOrEqual(0);
            });

            await test.step("Click `Курси`, search for the title and click `Відкрити →`", async () => {
                await dashboardPage.header.goToCourses();
                await coursesPage.fillSearch(title);
                await coursesPage.submitFilters();
                await coursesPage.catalogCard(title).openCourse();
                await expect(coursePage.locators.courseTitle).toHaveText(title);
                await expect
                    .poll(() => coursePage.horizontalOverflow())
                    .toBeLessThanOrEqual(0);
            });

            await test.step("Click `Записатися на курс`, then `Перейти до навчання`", async () => {
                await coursePage.enrol();
                await coursePage.goToLearning();
                await expect(lessonPage.locators.notesPanel).toBeVisible();
                await expect
                    .poll(() => lessonPage.horizontalOverflow())
                    .toBeLessThanOrEqual(0);
            });

            await test.step("Click `Позначити як прочитане`, open the tab `Вправи`, choose `Так` and click `Перевірити відповідь`", async () => {
                await lessonPage.markAsRead();
                await lessonPage.openExercisesTab();
                await quiz.chooseOption("Так");
                await quiz.checkAnswer();
                await expect(quiz.locators.status).toHaveText("✓ Правильно!");
            });

            await test.step("Click `До результатів →`", async () => {
                await lessonPage.goToResults();
                await expect(courseCard.locators.statusBadge).toHaveText(
                    "Завершено",
                );
                await expect(courseCard.locators.percent).toHaveText("100%");
                await expect
                    .poll(() => dashboardPage.horizontalOverflow())
                    .toBeLessThanOrEqual(0);
            });
        },
    );
});
