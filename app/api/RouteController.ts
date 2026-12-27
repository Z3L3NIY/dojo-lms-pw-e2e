import type { APIResponse } from "@playwright/test";
import {
    BaseController,
    type HttpMethod,
    type RequestOptions,
} from "./BaseController";

/**
 * What belongs to no resource: the health check, and the server's own contract for any address, such as pages,
 * static files, unknown routes and methods that a route lacks.
 */
export class RouteController extends BaseController {
    async getHealthRequest(options?: RequestOptions): Promise<APIResponse> {
        return this.send("GET", "/api/health", {}, options);
    }

    /**
     * Sends the method to the path, without a body. An endpoint that the app has belongs to the controller of its
     * resource: use this only for what has none.
     */
    async sendRequest(
        method: HttpMethod,
        path: string,
        options?: RequestOptions,
    ): Promise<APIResponse> {
        return this.send(method, path, {}, options);
    }
}
