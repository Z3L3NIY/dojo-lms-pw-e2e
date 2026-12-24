import { expect, test } from "@fixtures";
import { serverValidationCases } from "./sign-up.data";

test.describe("Rejected sign-up", () => {
    for (const { testId, title, overrides, error } of serverValidationCases) {
        test(
            `[${testId}] ${title}`,
            { tag: ["@api", "@sign-up"] },
            async ({ guestApi, unregisteredStudent }) => {
                await test.step("Sign up with invalid data", async () => {
                    const response = await guestApi.users.signUpRequest({
                        ...unregisteredStudent,
                        ...overrides,
                    });

                    expect(response.status()).toBe(400);
                    expect(await response.json()).toEqual({ error });
                });
            },
        );
    }
});
