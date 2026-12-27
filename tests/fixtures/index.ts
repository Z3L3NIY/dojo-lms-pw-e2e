import { mergeTests } from "@playwright/test";
import { test as apiTest } from "./api";
import { test as authTest } from "./auth";
import { test as cleanupTest } from "./cleanup";
import { test as consoleTest } from "./console";
import { test as lessonsTest } from "./lessons";
import { test as networkTest } from "./network";
import { test as pagesTest } from "./pages";
import { test as progressTest } from "./progress";

export const test = mergeTests(
    pagesTest,
    authTest,
    cleanupTest,
    consoleTest,
    networkTest,
    apiTest,
    lessonsTest,
    progressTest,
);
export { expect } from "@playwright/test";
export type { Api } from "./api";
export type { RegisteredStudent } from "./auth";
export type { Cleanup } from "./cleanup";
export type { CreateCourseWithWork, CreatedCourse } from "./lessons";
export type { PageObjects } from "./pages";
export type { ChapterWork } from "./progress";
