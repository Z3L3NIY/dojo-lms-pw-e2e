import type { ConsoleErrorRule } from "@utils";

/** The homework task of the lessons of this area. */
export const taskText = "Завдання";

/** The student's homework answer. */
export const answerText = "Моя відповідь";

export const busyText = "Зачекайте…";

export const phoneViewport = { width: 390, height: 844 };

/** The console error of a request that a test aborts. */
export const abortedRequest = (url: string | RegExp): ConsoleErrorRule => ({
    message: "net::ERR_FAILED",
    url,
    reason: "The test gives this request no response",
});

/** The console error of a page that doesn't exist. */
export const missingPage = (url: string | RegExp): ConsoleErrorRule => ({
    message: "status of 404",
    url,
    reason: "The test opens a page that doesn't exist",
});
