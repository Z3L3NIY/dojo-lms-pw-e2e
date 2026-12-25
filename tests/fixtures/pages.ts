import { test as base, type Page } from "@playwright/test";
import {
    CoursePage,
    CoursesPage,
    DashboardPage,
    LessonPage,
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

    openNewTab: async ({ context }, use) => {
        await use(async () => {
            const page = await context.newPage();
            return { page, ...createPageObjects(page) };
        });
    },
});
