export { getSession, type Session } from "./session/session";
export { matchesRule } from "./console/consoleErrorRules";
export type { ConsoleErrorRule } from "./console/consoleErrorRules";
export { knownConsoleErrors } from "./console/knownConsoleErrors";
export { cookieAttributes, setCookieHeaders } from "./cookies/setCookie";
export { collectStatuses } from "./requests/collectStatuses";
export {
    acceptConfirm,
    acceptConfirmOnly,
    dismissConfirmAndGetText,
} from "./dialogs/confirm";
