import { expect, Page, test } from "@playwright/test";

// Referral links: ?ref=<code>. See util/referral.ts.

const COOKIE = "referral_code";

async function referralCookie(page: Page): Promise<string | undefined> {
    const cookies = await page.context().cookies();
    return cookies.find(cookie => cookie.name === COOKIE)?.value;
}

/** Mocks Adonix for a signed-in applicant. Returns the claim request bodies. */
async function mockSignedIn(
    page: Page,
    claimStatus = 200
): Promise<{ claims: unknown[] }> {
    const seen = { claims: [] as unknown[] };
    await page.route(
        /^https?:\/\/[^/]+\/(auth|registration|referral|user)(\/|$)/,
        async route => {
            const request = route.request();
            const path = new URL(request.url()).pathname;
            const headers = {
                "Access-Control-Allow-Origin": request.headers().origin || "*",
                "Access-Control-Allow-Credentials": "true",
                "Access-Control-Allow-Headers": "content-type",
                "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS"
            };
            if (request.method() === "OPTIONS") {
                await route.fulfill({ status: 204, headers });
                return;
            }
            if (path === "/referral/claim/") {
                seen.claims.push(request.postDataJSON());
                await route.fulfill({
                    status: claimStatus,
                    headers,
                    json:
                        claimStatus === 200
                            ? { claimed: true }
                            : { error: "InternalError" }
                });
                return;
            }
            if (path === "/registration" || path === "/registration/draft") {
                // A new applicant: no submission and no draft yet.
                await route.fulfill({
                    status: 404,
                    headers,
                    json: { error: "NotFound" }
                });
                return;
            }
            let data: object = {};
            if (path === "/auth/token") data = { jwt: "browser-test-token" };
            else if (path === "/registration/status/") data = { alive: true };
            await route.fulfill({ status: 200, headers, json: data });
        }
    );
    return seen;
}

test.describe("Referral links", () => {
    test("a referral link keeps its code in a cookie, in lower case", async ({
        page
    }) => {
        await page.goto("/faq?ref=Jane-Doe");
        await expect.poll(() => referralCookie(page)).toBe("jane-doe");
    });

    test("text that cannot be a code is ignored", async ({ page }) => {
        for (const bad of ["-jane", "jane%20doe", "a".repeat(41), "j/d"]) {
            await page.goto(`/faq?ref=${bad}`);
            await page.waitForLoadState("networkidle");
            expect(await referralCookie(page)).toBeUndefined();
        }
    });

    test("a newer link replaces the code of an older one", async ({ page }) => {
        await page.goto("/faq?ref=first");
        await expect.poll(() => referralCookie(page)).toBe("first");
        await page.goto("/faq?ref=second");
        await expect.poll(() => referralCookie(page)).toBe("second");
    });

    test("/register keeps the code on the way to the form", async ({
        page
    }) => {
        await mockSignedIn(page);
        await page.goto("/register?ref=jane-doe");
        await expect(page).toHaveURL(/\/register\/general\?ref=jane-doe/);
    });

    test("the registration page sends the code from the cookie, then removes the cookie", async ({
        page
    }) => {
        const seen = await mockSignedIn(page);
        await page.goto("/faq?ref=jane-doe");
        await expect.poll(() => referralCookie(page)).toBe("jane-doe");

        await page.goto("/register/general");
        await expect.poll(() => seen.claims).toEqual([{ code: "jane-doe" }]);
        await expect.poll(() => referralCookie(page)).toBeUndefined();
    });

    test("the code in the URL wins over the code in the cookie", async ({
        page
    }) => {
        const seen = await mockSignedIn(page);
        await page.goto("/faq?ref=from-cookie");
        await expect.poll(() => referralCookie(page)).toBe("from-cookie");

        await page.goto("/register/general?ref=from-url");
        await expect.poll(() => seen.claims).toEqual([{ code: "from-url" }]);
    });

    test("no claim is sent without a code", async ({ page }) => {
        const seen = await mockSignedIn(page);
        await page.goto("/register/general");
        await expect(
            page.getByRole("heading", { name: "Personal Details" })
        ).toBeVisible();
        expect(seen.claims).toEqual([]);
    });

    test("a failed claim keeps the cookie and does not stop the form", async ({
        page
    }) => {
        const seen = await mockSignedIn(page, 500);
        await page.goto("/register/general?ref=jane-doe");
        await expect(
            page.getByRole("heading", { name: "Personal Details" })
        ).toBeVisible();
        await expect.poll(() => seen.claims.length).toBe(1);
        expect(await referralCookie(page)).toBe("jane-doe");
    });

    test("sign-in from the page keeps the code on the callback URL", async ({
        page
    }) => {
        // Signed out: registration is open, and there is no token.
        await page.route(
            /^https?:\/\/[^/]+\/(auth|registration)(\/|$)/,
            async route => {
                const request = route.request();
                const path = new URL(request.url()).pathname;
                const headers = {
                    "Access-Control-Allow-Origin":
                        request.headers().origin || "*",
                    "Access-Control-Allow-Credentials": "true"
                };
                if (request.method() === "OPTIONS") {
                    await route.fulfill({ status: 204, headers });
                } else if (path.startsWith("/auth/login/google/")) {
                    await route.fulfill({ status: 200, body: "Auth Mock" });
                } else if (path === "/registration/status/") {
                    await route.fulfill({
                        status: 200,
                        headers,
                        json: { alive: true }
                    });
                } else {
                    await route.fulfill({
                        status: 401,
                        headers,
                        json: { error: "NoToken" }
                    });
                }
            }
        );
        const authRequest = page.waitForRequest(request =>
            request.url().includes("/auth/login/google/")
        );
        await page.goto("/register/general?ref=Jane-Doe");
        const authUrl = (await authRequest).url();
        const callback = new URL(
            new URL(authUrl).searchParams.get("redirect") ?? ""
        );
        expect(callback.pathname).toBe("/register/general");
        expect(callback.searchParams.get("ref")).toBe("jane-doe");
        expect(await referralCookie(page)).toBe("jane-doe");
    });

    test("the open-in-browser page gives a link with the code on it", async ({
        page
    }, testInfo) => {
        const baseURL = testInfo.project.use.baseURL || "http://127.0.0.1:3023";
        await page.goto("/open-in-browser?next=/register&ref=Jane-Doe");
        await expect(
            page.getByRole("heading", {
                name: /open this page in your browser/i
            })
        ).toBeVisible();
        await expect(page.getByTestId("open-in-browser-link")).toHaveText(
            `${baseURL}/register?ref=jane-doe`
        );
        await expect(
            page.getByRole("link", { name: "Continue in this app" })
        ).toHaveAttribute("href", "/register?ref=jane-doe&inapp=continue");
    });

    test("the open-in-browser page ignores a target that is not a path on this site", async ({
        page
    }, testInfo) => {
        const baseURL = testInfo.project.use.baseURL || "http://127.0.0.1:3023";
        for (const next of ["https://example.com/x", "//example.com", "x"]) {
            await page.goto(
                `/open-in-browser?next=${encodeURIComponent(next)}`
            );
            await expect(page.getByTestId("open-in-browser-link")).toHaveText(
                `${baseURL}/register`
            );
        }
    });
});
