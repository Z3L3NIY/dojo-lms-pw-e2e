import { test as base, type Page } from "@playwright/test";
import {
    AdminChapterPage,
    AdminCoursePage,
    AdminCoursesPage,
    CoursePage,
    CoursesPage,
    DashboardPage,
    LessonPage,
    NotFoundPage,
    SignInPage,
    SignUpPage,
} from "@pages";

/** The only place where page objects are constructed. */
export const createPageObjects = (page: Page) => ({
    signInPage: new SignInPage(page),
    signUpPage: new SignUpPage(page),
    dashboardPage: new DashboardPage(page),
    coursesPage: new CoursesPage(page),
    coursePage: new CoursePage(page),
    lessonPage: new LessonPage(page),
    adminCoursesPage: new AdminCoursesPage(page),
    adminCoursePage: new AdminCoursePage(page),
    adminChapterPage: new AdminChapterPage(page),
    notFoundPage: new NotFoundPage(page),
});

export type PageObjects = ReturnType<typeof createPageObjects>;

/** A page opened by a test, with its own page objects. */
export type Tab = PageObjects & { page: Page };

type PageFixtures = PageObjects & {
    pageObjects: PageObjects;
    /** Opens a second tab in the test's browser: same session, own page objects. */
    openNewTab: () => Promise<Tab>;
};

export const test = base.extend<PageFixtures>({
    pageObjects: async ({ page }, use) => {
        await use(createPageObjects(page));
    },

    signInPage: async ({ pageObjects }, use) => {
        await use(pageObjects.signInPage);
    },
    signUpPage: async ({ pageObjects }, use) => {
        await use(pageObjects.signUpPage);
    },
    dashboardPage: async ({ pageObjects }, use) => {
        await use(pageObjects.dashboardPage);
    },
    coursesPage: async ({ pageObjects }, use) => {
        await use(pageObjects.coursesPage);
    },
    coursePage: async ({ pageObjects }, use) => {
        await use(pageObjects.coursePage);
    },
    lessonPage: async ({ pageObjects }, use) => {
        await use(pageObjects.lessonPage);
    },
    adminCoursesPage: async ({ pageObjects }, use) => {
        await use(pageObjects.adminCoursesPage);
    },
    adminCoursePage: async ({ pageObjects }, use) => {
        await use(pageObjects.adminCoursePage);
    },
    adminChapterPage: async ({ pageObjects }, use) => {
        await use(pageObjects.adminChapterPage);
    },
    notFoundPage: async ({ pageObjects }, use) => {
        await use(pageObjects.notFoundPage);
    },

    openNewTab: async ({ context }, use) => {
        await use(async () => {
            const page = await context.newPage();
            return { page, ...createPageObjects(page) };
        });
    },
});
