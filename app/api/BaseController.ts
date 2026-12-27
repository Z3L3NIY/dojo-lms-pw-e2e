import type { APIRequestContext, APIResponse } from "@playwright/test";
import { env } from "@config";

export type HttpMethod =
    "GET" | "HEAD" | "POST" | "PATCH" | "PUT" | "DELETE" | "OPTIONS";

export type RequestOptions = {
    /** Sends a GET as HEAD: the same address and headers. */
    asHead?: boolean;
    /** `0` returns a redirect itself. Without it, redirects are followed. */
    maxRedirects?: number;
    /** Replaces a default header, or removes it with `undefined`. */
    headers?: {
        Origin?: string;
        "Content-Type"?: string;
        Cookie?: string;
        /** Asks a page for its React Server Components payload. */
        RSC?: string;
    };
};

type RequestContent = {
    /** JSON body. A string or a Buffer is sent unchanged, so it can be broken JSON or no JSON at all. */
    data?: unknown;
    multipart?: NonNullable<
        Parameters<APIRequestContext["fetch"]>[1]
    >["multipart"];
    /** `URLSearchParams` can repeat a name. */
    params?: Record<string, string> | URLSearchParams;
};

// The app's documented JSON API. The session is the `dojo_session` cookie of the request context.
export abstract class BaseController {
    protected readonly request: APIRequestContext;

    constructor(request: APIRequestContext) {
        this.request = request;
    }

    /** Sends one request with the headers the app requires, and returns the raw response. */
    protected async send(
        method: HttpMethod,
        url: string,
        { data, multipart, params }: RequestContent = {},
        { headers, asHead, maxRedirects }: RequestOptions = {},
    ): Promise<APIResponse> {
        const allHeaders = {
            ...(["POST", "PATCH", "DELETE"].includes(method) && {
                Origin: new URL(env.BASE_URL).origin,
            }),
            ...(data !== undefined && { "Content-Type": "application/json" }),
            ...headers,
        };

        return this.request.fetch(url, {
            method: method === "GET" && asHead ? "HEAD" : method,
            maxRedirects,
            params,
            multipart,
            data: data === undefined ? undefined : toBody(data),
            headers: Object.fromEntries(
                Object.entries(allHeaders).filter(
                    (header): header is [string, string] =>
                        header[1] !== undefined,
                ),
            ),
        });
    }

    /** Fails with the server's answer, so a broken setup explains itself. */
    protected async checkStatus(
        response: APIResponse,
        expected: number,
    ): Promise<void> {
        if (response.status() === expected) return;
        throw new Error(
            `${response.url()} answered ${response.status()} instead of ${expected}: ${await response.text()}`,
        );
    }
}

/** A Buffer, because Playwright would turn the string `{bad` into the valid JSON `"{bad"`. */
function toBody(data: unknown): Buffer {
    if (Buffer.isBuffer(data)) return data;
    return Buffer.from(typeof data === "string" ? data : JSON.stringify(data));
}
