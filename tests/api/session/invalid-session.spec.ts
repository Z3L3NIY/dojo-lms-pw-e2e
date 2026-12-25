// plan: specs/session.plan.md
import { demoCourse, messages } from "@data";
import { expect, test } from "@fixtures";

test.describe("Invalid session cookie", () => {
    test(
        "[API-0405] A changed session token is rejected",
        { tag: ["@api", "@session"] },
        async ({ guestApi, registeredStudent }) => {
            const token =
                await test.step("Take the token from the student's session", async () => {
                    const cookie = registeredStudent.session.cookies.find(
                        ({ name }) => name === "dojo_session",
                    );
                    expect(cookie?.value).toMatch(/^[0-9a-f]+$/);
                    return String(cookie?.value);
                });

            await test.step("Send the request with the student's token, its last character replaced by another hexadecimal digit", async () => {
                // The next digit, so it differs from any original one
                const lastDigit = Number.parseInt(token.slice(-1), 16);
                const otherDigit = ((lastDigit + 1) % 16).toString(16);
                const response = await guestApi.enrolments.enrolRequest(
                    demoCourse.id,
                    {
                        headers: {
                            Cookie: `dojo_session=${token.slice(0, -1)}${otherDigit}`,
                        },
                    },
                );

                expect(response.status()).toBe(401);
                expect(await response.json()).toEqual({
                    error: messages.signInRequired,
                });
            });

            await test.step("Send the request with the unchanged token", async () => {
                const response = await guestApi.enrolments.enrolRequest(
                    demoCourse.id,
                    { headers: { Cookie: `dojo_session=${token}` } },
                );

                expect(response.status()).toBe(200);
            });
        },
    );

    const rejectedCookies = [
        {
            testId: "API-0406",
            title: "Made-up token is rejected",
            value: "a".repeat(64),
        },
        {
            testId: "API-0407",
            title: "Text in the cookie is rejected",
            value: "not-a-session-token",
        },
        { testId: "API-0408", title: "Empty cookie is rejected", value: "" },
    ];

    for (const row of rejectedCookies) {
        test(
            `[${row.testId}] ${row.title}`,
            { tag: ["@api", "@session"] },
            async ({ guestApi }) => {
                await test.step("Send the request with the cookie value from the table", async () => {
                    const response = await guestApi.enrolments.enrolRequest(
                        demoCourse.id,
                        { headers: { Cookie: `dojo_session=${row.value}` } },
                    );

                    expect(response.status()).toBe(401);
                    expect(await response.json()).toEqual({
                        error: messages.signInRequired,
                    });
                });
            },
        );
    }
});
