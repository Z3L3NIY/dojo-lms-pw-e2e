import type { APIRequestContext, APIResponse } from "@playwright/test";
import { env } from "../config/env.js";

export interface CreateUserRequest {
    name: string;
    email: string;
    password: string;
}

export interface SignInRequest {
    email: string;
    password: string;
}

export interface UserResponse {
    user: {
        id: string;
        name: string;
        email: string;
        role: "ADMIN" | "STUDENT";
    };
}

export class UserController {
    private request: APIRequestContext;

    constructor(request: APIRequestContext) {
        this.request = request;
    }

    async createUser(body: CreateUserRequest): Promise<APIResponse> {
        return this.request.post("/api/auth/sign-up", {
            data: body,
            headers: { Origin: new URL(env.BASE_URL).origin },
        });
    }

    async signIn(body: SignInRequest): Promise<APIResponse> {
        return this.request.post("/api/auth/sign-in", {
            data: body,
            headers: { Origin: new URL(env.BASE_URL).origin },
        });
    }
}
