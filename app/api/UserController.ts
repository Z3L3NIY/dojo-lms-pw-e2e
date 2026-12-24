import type { APIResponse } from "@playwright/test";
import { BaseController, type RequestOptions } from "./BaseController";
import type { SignUpData, User } from "./UserController.types";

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

    async signInRequest(
        data: unknown,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send("POST", "/api/auth/sign-in", { data }, options);
    }
}
