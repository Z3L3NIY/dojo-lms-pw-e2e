import { test as base, expect, type Cookie } from "@playwright/test";
import { SignInPage } from "../pages/SignInPage/SignInPage.js";
import { SignUpPage } from "../pages/SignUpPage/SignUpPage.js";
import { HeaderComponent } from "../components/HeaderComponent/HeaderComponent.js";
import { DashboardPage } from "../pages/DashboardPage/DashboardPage.js";
import { createUserCredentials } from "../utils/create-user-credentials.js";
import {
    UserController,
    type UserResponse,
} from "../controllers/UserController.js";
import { CoursesPage } from "../pages/CoursesPage/CoursesPage.js";

const SESSION_COOKIE = "dojo_session";

type RegisteredUser = UserResponse["user"] & { sessionCookie: Cookie };

type CustomFixtures = {
    signInPage: SignInPage;
    signUpPage: SignUpPage;
    dashboardPage: DashboardPage;
    coursesPage: CoursesPage;

    headerComponent: HeaderComponent;

    userToSignUp: { name: string; email: string; password: string };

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

    userToSignUp: async ({}, use) => {
        await use(createUserCredentials());
    },

    registeredUser: async ({ request, userToSignUp }, use) => {
        const response = await new UserController(request).createUser(
            userToSignUp,
        );
        expect(response.status()).toBe(201);

        const { user }: UserResponse = await response.json();
        expect(user.name).toBe(userToSignUp.name);
        expect(user.email).toBe(userToSignUp.email);

        const { cookies } = await request.storageState();
        const sessionCookie = cookies.find(
            ({ name }) => name === SESSION_COOKIE,
        );
        if (!sessionCookie) {
            throw new Error(`Sign-up did not set the ${SESSION_COOKIE} cookie`);
        }

        await use({ ...user, sessionCookie });
    },

    signedInUser: async ({ context, registeredUser }, use) => {
        await context.addCookies([registeredUser.sessionCookie]);

        await use(registeredUser);
    },
});

export { test, expect };
