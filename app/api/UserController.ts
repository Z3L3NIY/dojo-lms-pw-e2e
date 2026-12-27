import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";
import type { Credentials, SignUpData, User } from "./UserController.types";

export class UserController extends BaseController {
    /** Also signs in: the request context gets the new user's session. */
    async signUp(data: SignUpData): Promise<User> {
        const response = await this.signUpRequest(data);
        await this.checkStatus(response, 201);
        const { user } = (await response.json()) as { user: User };
        return user;
    }

    async signUpRequest(
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("POST", "/api/auth/sign-up", { data }, options);
    }

    async signIn(credentials: Credentials): Promise<User> {
        const response = await this.signInRequest(credentials);
        await this.checkStatus(response, 200);
        const { user } = (await response.json()) as { user: User };
        return user;
    }

    async signInRequest(
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("POST", "/api/auth/sign-in", { data }, options);
    }

    /** Ends the session of the request context and removes its cookie. */
    async signOutRequest(options?: RequestOptions): Promise<APIResponse> {
        return this.send("POST", "/api/auth/sign-out", {}, options);
    }

    /** The sign-out with a body of your own: the app doesn't read one. */
    async signOutBodyRequest(
        body: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("POST", "/api/auth/sign-out", { data: body }, options);
    }

    /** The admin deletes another user. */
    async deleteUser(userId: string): Promise<void> {
        const response = await this.deleteUserRequest(userId);
        await this.checkStatus(response, 200);
    }

    async deleteUserRequest(
        userId: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("DELETE", `/api/users/${userId}`, {}, options);
    }
}
