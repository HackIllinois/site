import { test, expect } from "@playwright/test";

for (const width of [1440, 390, 320]) {
    test(`prize page and section links work at ${width}px`, async ({
        page
    }) => {
        await page.setViewportSize({ width, height: 900 });
        const errors: string[] = [];
        page.on("pageerror", error => errors.push(error.message));
        await page.goto("/prizes");
        await expect(
            page.getByRole("heading", { name: "Prizes", exact: true })
        ).toBeVisible();
        await expect(page.getByText(/sample prize information/i)).toHaveCount(
            0
        );
        const navigation = page.getByRole("navigation", {
            name: "Prize sections"
        });
        await expect(navigation).toBeVisible();
        for (const name of ["Path", "Track", "Company", "Extra"]) {
            await navigation.getByRole("link", { name, exact: true }).click();
            await expect(page).toHaveURL(
                new RegExp(`#${name.toLowerCase()}-prizes$`)
            );
            await expect(
                page.getByRole("heading", {
                    name: `${name} Prizes`,
                    exact: true
                })
            ).toBeInViewport();
        }
        await expect(page.locator("main article")).toHaveCount(11);
        expect(
            await page.evaluate(
                () => document.documentElement.scrollWidth <= window.innerWidth
            )
        ).toBe(true);
        expect(
            await page
                .locator("main img")
                .evaluateAll(images =>
                    images.every(
                        image =>
                            (image as HTMLImageElement).complete &&
                            (image as HTMLImageElement).naturalWidth > 0
                    )
                )
        ).toBe(true);
        expect(errors).toEqual([]);
    });
}

test("section signpost scrolls to that section header", async ({ page }) => {
    await page.goto("/prizes");
    const link = page
        .getByRole("navigation", { name: "Prize sections" })
        .getByRole("link", { name: "Track", exact: true });
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#track-prizes$/);
    const heading = page.getByRole("heading", {
        name: "Track Prizes",
        exact: true
    });
    await expect(heading).toBeInViewport();
    const belowNav = await heading.evaluate(element => {
        const top = element.getBoundingClientRect().top;
        const header = document.querySelector("header");
        const navBottom = header ? header.getBoundingClientRect().bottom : 0;
        return top >= navBottom - 1;
    });
    expect(belowNav).toBe(true);
});

test("wagon rolls once and stays parked when motion is reduced", async ({
    browser
}) => {
    const moving = await browser.newContext();
    const page = await moving.newPage();
    await page.goto("http://127.0.0.1:3018/prizes");
    const wagon = page.locator("[data-wagon]");
    await expect(wagon).toBeVisible();
    const wheel = page.locator("[data-wagon] img[src*='wheel-0']");
    expect(
        await wagon.evaluate(element =>
            element
                .getAnimations()
                .some(animation => animation.playState === "running")
        )
    ).toBe(true);
    expect(
        await wheel.evaluate(element =>
            element
                .getAnimations()
                .some(animation => animation.playState === "running")
        )
    ).toBe(true);
    const finished = await wagon.evaluate(element => {
        for (const animation of element.getAnimations()) animation.finish();
        const box = element.getBoundingClientRect();
        return { left: box.left, right: box.right, width: window.innerWidth };
    });
    expect(finished.left).toBeLessThan(finished.width * 0.04);
    expect(finished.right).toBeGreaterThan(finished.width * 0.1);
    expect(finished.right).toBeLessThan(finished.width * 0.32);
    await moving.close();

    const still = await browser.newContext({ reducedMotion: "reduce" });
    const parked = await still.newPage();
    await parked.setViewportSize({ width: 1440, height: 900 });
    await parked.goto("http://127.0.0.1:3018/prizes");
    const parkedWagon = parked.locator("[data-wagon]");
    await expect(parkedWagon).toBeVisible();
    const parkedBox = await parkedWagon.evaluate(element => {
        const box = element.getBoundingClientRect();
        const wheel = element.querySelector("img[src*='wheel-0']");
        return {
            running: element
                .getAnimations()
                .some(animation => animation.playState === "running"),
            wheelRunning: wheel
                ? wheel
                      .getAnimations()
                      .some(animation => animation.playState === "running")
                : true,
            left: box.left,
            right: box.right,
            width: window.innerWidth
        };
    });
    expect(parkedBox.running).toBe(false);
    expect(parkedBox.wheelRunning).toBe(false);
    expect(parkedBox.left).toBeGreaterThan(parkedBox.width * 0.62);
    expect(parkedBox.right).toBeGreaterThan(parkedBox.width * 0.78);
    await still.close();
});

test("wagon starts tucked behind the right rock", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/prizes");
    const start = await page.evaluate(() => {
        const wagon = document.querySelector("[data-wagon]");
        if (!wagon) return null;
        for (const animation of wagon.getAnimations()) {
            animation.pause();
            animation.currentTime = 0;
        }
        const box = wagon.getBoundingClientRect();
        return {
            left: box.left / window.innerWidth,
            right: box.right / window.innerWidth
        };
    });
    expect(start).not.toBeNull();
    expect(start?.left).toBeGreaterThan(0.62);
    expect(start?.right).toBeGreaterThan(0.78);
});

test("wagon parks beside the signpost on a phone", async ({ browser }) => {
    for (const [width, minVisible] of [
        [390, 40],
        [320, 70]
    ] as const) {
        const context = await browser.newContext({
            viewport: { width, height: 844 }
        });
        const page = await context.newPage();
        await page.goto("http://127.0.0.1:3018/prizes");
        const parked = await page.evaluate(() => {
            const wagon = document.querySelector("[data-wagon]");
            if (!wagon) return null;
            for (const animation of wagon.getAnimations()) {
                animation.pause();
                animation.currentTime = 0;
            }
            const wagonBox = wagon.getBoundingClientRect();
            const tips = [
                ...document.querySelectorAll(
                    "nav[aria-label='Prize sections'] a"
                )
            ].map(link => link.getBoundingClientRect().right);
            return {
                gap: wagonBox.left - Math.max(...tips),
                visible:
                    Math.min(wagonBox.right, window.innerWidth) - wagonBox.left
            };
        });
        expect(parked).not.toBeNull();
        expect(parked?.gap).toBeGreaterThanOrEqual(0);
        expect(parked?.visible).toBeGreaterThan(minVisible);
        expect(parked?.visible).toBeLessThan(width);
        await context.close();
    }
});

test("signpost signs brighten on hover and keyboard focus", async ({
    page
}) => {
    await page.goto("/prizes");
    const link = page
        .getByRole("navigation", { name: "Prize sections" })
        .getByRole("link", { name: "Path", exact: true });
    expect(
        await link.evaluate(
            element => getComputedStyle(element, "::before").opacity
        )
    ).toBe("0");
    await link.hover();
    await expect
        .poll(() =>
            link.evaluate(
                element => getComputedStyle(element, "::before").opacity
            )
        )
        .toBe("1");
    await page.keyboard.press("Tab");
    const focused = page
        .getByRole("navigation", { name: "Prize sections" })
        .getByRole("link", { name: "Track", exact: true });
    await focused.focus();
    await expect
        .poll(() =>
            focused.evaluate(
                element => getComputedStyle(element, "::before").opacity
            )
        )
        .toBe("1");
});

test("phone section links respond to touch", async ({ browser }) => {
    const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true
    });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:3018/prizes");
    await page
        .getByRole("navigation", { name: "Prize sections" })
        .getByRole("link", { name: "Company", exact: true })
        .tap();
    await expect(page).toHaveURL(/#company-prizes$/);
    const heading = page.getByRole("heading", {
        name: "Company Prizes",
        exact: true
    });
    await expect(heading).toBeInViewport();
    const clearOfBadge = await heading.evaluate(element => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const ink = range.getBoundingClientRect();
        const badge = document.querySelector('header a[href*="mlh"]');
        if (!badge) return false;
        const box = badge.getBoundingClientRect();
        const overlapX =
            Math.min(ink.right, box.right) - Math.max(ink.left, box.left);
        const overlapY =
            Math.min(ink.bottom, box.bottom) - Math.max(ink.top, box.top);
        return overlapX <= 1 || overlapY <= 1;
    });
    expect(clearOfBadge).toBe(true);
    await context.close();
});

test("section introductions are omitted without removing prize cards", async ({
    page
}) => {
    await page.goto("/prizes");
    for (const text of [
        "Awarded to the entire winning team, not per member.",
        "Designed by our sponsors to provide a specialized topic to center your project around. Each team can only compete in ONE track. Each track winning team will also receive a $2500 cash prize.",
        "Awarded to each member of the winning team."
    ]) {
        await expect(page.getByText(text, { exact: true })).toHaveCount(0);
    }
    await expect(page.locator("main section header p")).toHaveCount(0);
    await expect(page.locator("main article")).toHaveCount(11);
});

test("barrel signs fit their reward text, including the current sample cards", async ({
    page
}) => {
    for (const width of [1440, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/prizes");
        await expect(
            page.locator("main article [data-prize-sign]")
        ).toHaveCount(11);
        await expect(page.locator("main article > div > p")).toHaveCount(0);
        await expect(
            page.locator("main article").getByText(/^(stripe|Modal)$/)
        ).toHaveCount(0);
        const signs = page.locator("[data-prize-sign]");
        expect(
            await signs.evaluateAll(elements =>
                elements.every(element => {
                    const barrel = element.parentElement?.querySelector("img");
                    if (!barrel) return false;
                    return (
                        element.scrollHeight <= element.clientHeight &&
                        element.scrollWidth <= element.clientWidth &&
                        element.getBoundingClientRect().bottom <=
                            barrel.getBoundingClientRect().bottom + 1
                    );
                })
            )
        ).toBe(true);
        await expect(
            signs.getByText("$5k of OpenAI API credits for each member", {
                exact: true
            })
        ).toHaveCount(2);
        await expect(
            signs.getByText(
                "Honorable Mention: $500 for the team, $100 Amazon gift card for each team member",
                { exact: true }
            )
        ).toHaveCount(1);
    }
});
