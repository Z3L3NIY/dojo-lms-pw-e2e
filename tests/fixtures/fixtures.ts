import { test as base, expect, type Cookie } from "@playwright/test";
import { SignInPage } from "../../app/ui/pages/SignInPage/SignInPage.js";
import { SignUpPage } from "../../app/ui/pages/SignUpPage/SignUpPage.js";
import { DashboardPage } from "../../app/ui/pages/DashboardPage/DashboardPage.js";
import { CoursesPage } from "../../app/ui/pages/CoursesPage/CoursesPage.js";
import { HeaderComponent } from "../../app/ui/components/HeaderComponent/HeaderComponent.js";
import {
    UserController,
    type UserResponse,
} from "../../app/api/UserController.js";
import {
    createUserCredentials,
    type UserCredentials,
} from "../../utils/create-user-credentials.js";

const SESSION_COOKIE = "dojo_session";

type RegisteredUser = UserResponse["user"] & {
    password: string;
    sessionCookie: Cookie;
};

type CustomFixtures = {
    signInPage: SignInPage;
    signUpPage: SignUpPage;
    dashboardPage: DashboardPage;
    coursesPage: CoursesPage;

    headerComponent: HeaderComponent;

    userController: UserController;

    unregisteredUser: UserCredentials;

    registeredUser: RegisteredUser;
    signedInUser: RegisteredUser;
};

const test = base.extend<CustomFixtures>({
    signInPage: async ({ page }, use) => {
        const loginPage = new SignInPage(page);

        await use(loginPage);
    },
    signUpPage: async ({ page }, use) => {
        const signUpPage = new SignUpPage(page);

        await use(signUpPage);
    },
    dashboardPage: async ({ page }, use) => {
        const dashboardPage = new DashboardPage(page);

        await use(dashboardPage);
    },
    coursesPage: async ({ page }, use) => {
        const coursesPage = new CoursesPage(page);

        await use(coursesPage);
    },

    headerComponent: async ({ page }, use) => {
        const headerComponent = new HeaderComponent(page);

        await use(headerComponent);
    },

    userController: async ({ request }, use) => {
        const userController = new UserController(request);

        await use(userController);
    },

    unregisteredUser: async ({}, use) => {
        await use(createUserCredentials());
    },

    registeredUser: async (
        { request, userController, unregisteredUser },
        use,
    ) => {
        const response = await userController.signUp(unregisteredUser);
        expect(response.status()).toBe(201);

        const { user }: UserResponse = await response.json();
        expect(user.name).toBe(unregisteredUser.name);
        expect(user.email).toBe(unregisteredUser.email);

        const { cookies } = await request.storageState();
        const sessionCookie = cookies.find(
            ({ name }) => name === SESSION_COOKIE,
        );
        if (!sessionCookie) {
            throw new Error(`Sign-up did not set the ${SESSION_COOKIE} cookie`);
        }

        await use({
            ...user,
            password: unregisteredUser.password,
            sessionCookie,
        });
    },

    signedInUser: async ({ context, registeredUser }, use) => {
        await context.addCookies([registeredUser.sessionCookie]);

        const signedInUser = registeredUser;
        await use(signedInUser);
    },
});

export { test, expect };
