import { expect, test, type Locator } from "@playwright/test";

async function expectGlassFooter(footer: Locator) {
    await expect(footer).toHaveCSS("backdrop-filter", /blur\(14px\)/);
    const scrim = await footer.evaluate(el => {
        const bg = getComputedStyle(el).backgroundColor;
        const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!m) return null;
        return {
            r: Number(m[1]),
            g: Number(m[2]),
            b: Number(m[3]),
            a: m[4] === undefined ? 1 : Number(m[4])
        };
    });
    expect(scrim).not.toBeNull();
    expect(scrim!.r).toBe(0);
    expect(scrim!.g).toBe(0);
    expect(scrim!.b).toBe(0);
    expect(scrim!.a).toBeGreaterThanOrEqual(0.08);
    expect(scrim!.a).toBeLessThanOrEqual(0.25);
}

test("unknown routes return 404 with visible error content above the glass footer", async ({
    page
}) => {
    const response = await page.goto("/skdnfjeke");
    expect(response?.status()).toBe(404);

    const heading = page.getByRole("heading", {
        name: "Page not found",
        exact: true
    });
    await expect(heading).toBeVisible();
    await expect(heading).toBeInViewport();

    const homeLink = page.getByRole("link", {
        name: "Return to the home page",
        exact: true
    });
    await expect(homeLink).toBeVisible();
    await expect(homeLink).toHaveAttribute("href", "/");

    const footer = page.locator("#site-footer");
    await expect(footer).toBeVisible();
    const layout = await page.evaluate(() => {
        const footerEl = document.getElementById("site-footer")!;
        const headingEl = document.querySelector("h1")!;
        return {
            bodyHeight: document.body.getBoundingClientRect().height,
            viewportHeight: window.innerHeight,
            headingBottom: headingEl.getBoundingClientRect().bottom,
            footerTop: footerEl.getBoundingClientRect().top,
            noOverflow:
                document.documentElement.scrollWidth <= window.innerWidth
        };
    });

    expect(layout.bodyHeight).toBeGreaterThanOrEqual(layout.viewportHeight);
    expect(layout.footerTop).toBeGreaterThanOrEqual(layout.viewportHeight - 1);
    expect(layout.footerTop).toBeGreaterThan(layout.headingBottom);
    await expectGlassFooter(footer);
    expect(layout.noOverflow).toBe(true);
});

test("challenge last copy clears the overlapped glass footer on mobile", async ({
    page
}) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const response = await page.goto("/challenge");
    expect(response?.status()).toBe(200);

    await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
    });

    const layout = await page.evaluate(() => {
        const footer = document.getElementById("site-footer")!;
        const copy = [...document.querySelectorAll("p")].find(el =>
            el.textContent?.includes("Company Expo")
        );
        if (!copy) return null;
        const footerTop = footer.getBoundingClientRect().top;
        const copyBottom = copy.getBoundingClientRect().bottom;
        return { footerTop, copyBottom, gap: footerTop - copyBottom };
    });

    expect(layout).not.toBeNull();
    expect(layout!.gap).toBeGreaterThan(8);
});

for (const route of [
    "/",
    "/prizes",
    "/travel",
    "/challenge",
    "/job-board",
    "/legal"
]) {
    test(`${route} shows the site footer at the bottom`, async ({ page }) => {
        const response = await page.goto(route);
        expect(response?.status()).toBe(200);

        const footer = page.locator("#site-footer");
        await expect(footer).toHaveCount(1);
        await expect(page.getByRole("contentinfo")).toHaveCount(1);
        await footer.scrollIntoViewIfNeeded();
        await expect(footer).toBeVisible();

        await expect(
            footer.getByRole("link", { name: "MLH Code of Conduct" })
        ).toBeVisible();
        await expect(
            footer.getByRole("link", { name: "HackIllinois Info Site" })
        ).toBeVisible();
        await expect(
            footer.getByRole("link", { name: "Contact Us" })
        ).toBeVisible();
        await expect(footer.getByRole("link", { name: "Legal" })).toBeVisible();
        await expect(
            footer.getByRole("link", { name: "HackIllinois on Instagram" })
        ).toHaveAttribute("href", "https://www.instagram.com/hackillinois/");
        await expect(
            footer.getByRole("link", { name: "HackIllinois on LinkedIn" })
        ).toHaveAttribute(
            "href",
            "https://www.linkedin.com/company/hackillinois/"
        );
        await expect(
            footer.getByRole("link", { name: /Twitter|on X/i })
        ).toHaveCount(0);
        await expect(footer).toContainText("© HackIllinois 2027");

        const metrics = await page.evaluate(() => {
            const footerEl = document.getElementById("site-footer")!;
            const rect = footerEl.getBoundingClientRect();
            return {
                documentTop: rect.top + window.scrollY,
                noOverflow:
                    document.documentElement.scrollWidth <= window.innerWidth
            };
        });

        expect(metrics.documentTop).toBeGreaterThan(500);
        await expectGlassFooter(footer);
        expect(metrics.noOverflow).toBe(true);
    });
}

test("registration uses the same glass footer as the landing page", async ({
    page
}, testInfo) => {
    await page.route(
        /^https?:\/\/[^/]+\/(auth|registration)(\/|$)/,
        async route => {
            const path = new URL(route.request().url()).pathname;
            if (path.startsWith("/registration/backgrounds/")) {
                await route.continue();
                return;
            }
            const headers = {
                "Access-Control-Allow-Origin":
                    route.request().headers().origin || "*",
                "Access-Control-Allow-Credentials": "true"
            };
            if (route.request().method() === "OPTIONS") {
                await route.fulfill({ status: 204, headers });
                return;
            }
            let status = 200;
            let data: object = {};
            if (path === "/auth/token") data = { jwt: "browser-test-token" };
            else if (path === "/registration/status/") data = { alive: true };
            else if (
                path === "/registration/draft" &&
                route.request().method() === "GET"
            ) {
                data = {
                    firstName: "Test",
                    lastName: "Applicant",
                    age: "18",
                    email: "test@example.com",
                    phoneNumber: "2175550100"
                };
            } else if (path === "/registration") {
                status = 404;
                data = { error: "NotFound" };
            }
            await route.fulfill({ status, headers, json: data });
        }
    );

    const baseURL = testInfo.project.use.baseURL || "http://127.0.0.1:3023";
    await page.context().addCookies([
        {
            name: "jwt",
            value: "browser-test-token",
            url: baseURL
        }
    ]);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#background-information$/);

    const footer = page.locator("#site-footer");
    await expectGlassFooter(footer);

    await footer.getByRole("link", { name: "Legal" }).click();
    await expect(page).toHaveURL(/\/legal$/);
    await expectGlassFooter(footer);
});
