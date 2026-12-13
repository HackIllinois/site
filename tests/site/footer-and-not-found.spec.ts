import { expect, test, type Locator } from "@playwright/test";
import { prizesEnabled } from "../../app/prizes/availability";

async function expectGlassFooter(footer: Locator, { backed = true } = {}) {
    await expect(footer).toHaveCSS("position", "relative");
    await expect(footer).toHaveCSS("backdrop-filter", /blur\(14px\)/);
    await expect(footer).toHaveCSS("background-color", "rgba(0, 0, 0, 0.1)");
    const scrim = await footer.evaluate(el => {
        const marker = document.createElement("span");
        marker.style.color = "var(--footer-backing)";
        el.appendChild(marker);
        const backingColor = getComputedStyle(marker).color;
        marker.remove();
        const backingElement = document.querySelector<HTMLElement>(
            '[data-testid="footer-backing"]'
        )!;
        const backingStyleColor =
            getComputedStyle(backingElement).backgroundColor;
        const footerStyle = getComputedStyle(el);
        const footerRect = el.getBoundingClientRect();
        const backingRect = backingElement.getBoundingClientRect();
        const m = footerStyle.backgroundColor.match(
            /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/
        );
        if (!m) return null;
        return {
            r: Number(m[1]),
            g: Number(m[2]),
            b: Number(m[3]),
            a: m[4] === undefined ? 1 : Number(m[4]),
            glassBlur: footerStyle.backdropFilter,
            backing: backingStyleColor === backingColor,
            lowerBacking:
                Math.abs(
                    backingRect.top - footerRect.top - footerRect.height / 2
                ) < 1 && Math.abs(backingRect.bottom - footerRect.bottom) < 1,
            backingGlass: footerStyle.backgroundColor === "rgba(0, 0, 0, 0.1)"
        };
    });
    expect(scrim).not.toBeNull();
    expect(scrim!.r).toBe(0);
    expect(scrim!.g).toBe(0);
    expect(scrim!.b).toBe(0);
    expect(scrim!.a).toBeGreaterThanOrEqual(0.08);
    expect(scrim!.a).toBeLessThanOrEqual(0.25);
    expect(scrim!.glassBlur).toMatch(/blur\(14px\)/);
    if (backed) {
        expect(scrim!.backing).toBe(true);
        expect(scrim!.lowerBacking).toBe(true);
        expect(scrim!.backingGlass).toBe(true);
    } else {
        await expect(backingOf(footer)).toBeHidden();
    }
}

function backingOf(footer: Locator) {
    return footer.page().locator("#site-footer-backing");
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

for (const route of [
    "/",
    ...(prizesEnabled ? ["/prizes"] : []),
    "/travel",
    "/challenge",
    "/job-board",
    "/legal"
]) {
    test(`${route} shows the site footer at the bottom`, async ({ page }) => {
        if (route === "/job-board") {
            await page.route("**/job/", route =>
                route.fulfill({
                    status: 200,
                    contentType: "application/json",
                    body: "[]"
                })
            );
        }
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

test("HackOutlaws final bar copy clears the footer at 333px", async ({
    page
}) => {
    await page.setViewportSize({ width: 333, height: 610 });
    const response = await page.goto("/challenge");
    expect(response?.status()).toBe(200);
    await page.locator("#site-footer").scrollIntoViewIfNeeded();

    const clearance = await page.evaluate(() => {
        const finalText = [
            ...document.querySelectorAll(
                ".saloon > section:last-child h2, .saloon > section:last-child p"
            )
        ].filter(element => getComputedStyle(element).display !== "none");
        const footer = document.querySelector("#site-footer")!;
        return {
            lastTextBottom: Math.max(
                ...finalText.map(
                    element => element.getBoundingClientRect().bottom + scrollY
                )
            ),
            footerTop: footer.getBoundingClientRect().top + scrollY
        };
    });
    expect(clearance.lastTextBottom).toBeLessThanOrEqual(clearance.footerTop);
});

test("registration uses the glass footer without a solid backing band", async ({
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
    await expectGlassFooter(footer, { backed: false });

    await footer.getByRole("link", { name: "Legal" }).click();
    await expect(page).toHaveURL(/\/legal$/);
    await expectGlassFooter(footer);
});
