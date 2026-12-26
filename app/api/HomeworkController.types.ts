/** What the admin sends. `REVISION` needs a comment. */
export type ReviewData = {
    status: "ACCEPTED" | "REVISION";
    feedback: string;
};
