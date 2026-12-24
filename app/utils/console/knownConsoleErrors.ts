import type { ConsoleErrorRule } from "./consoleErrorRules";

/** Errors ignored in every test. Add one only if it isn't an app bug and can appear anywhere. */
export const knownConsoleErrors: ConsoleErrorRule[] = [];
