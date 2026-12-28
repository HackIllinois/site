import { expect, type Page, test } from "@playwright/test";

// Each testimonial table rises into place while you can see it: the rise
// starts as the table's top crosses the bottom of the screen and ends once
// the table is mostly in view, near the top of the screen.

const RISE_CQW = 10;

/** Scroll so the table's resting top sits at `at` of the screen height,
 * let the scroll spring settle, then return how far it still has to rise. */
async function riseLeftAt(page: Page, name: string, at: number) {
    const box = page.locator(`img[src$="/${name}.webp"]`).locator("..");
    await box.evaluate((el, at) => {
        const lift = new DOMMatrix(getComputedStyle(el).transform).m42;
        const rest = el.getBoundingClientRect().top + scrollY - lift;
        scrollTo(0, rest - innerHeight * at);
    }, at);
    await page.waitForTimeout(900);
    return box.evaluate(
        el =>
            new DOMMatrix(getComputedStyle(el).transform).m42 /
            (innerWidth / 100)
    );
}

for (const [label, viewport] of [
    ["desktop", { width: 1440, height: 900 }],
    ["wide desktop", { width: 1920, height: 1080 }],
    ["phone", { width: 390, height: 844 }]
] as const) {
    test.describe(`on a ${label}`, () => {
        test.use({ viewport });

        for (const name of [
            "testimonial-table-1",
            "testimonial-table-2",
            "testimonial-table-3"
        ]) {
            test(`${name} rises while it is on screen`, async ({ page }) => {
                await page.goto("/");
                // Not started while the table is still below the screen.
                expect(await riseLeftAt(page, name, 1.02)).toBeGreaterThan(
                    RISE_CQW * 0.95
                );
                // Still rising with its top halfway up the screen.
                const half = await riseLeftAt(page, name, 0.5);
                expect(half).toBeGreaterThan(RISE_CQW * 0.2);
                expect(half).toBeLessThan(RISE_CQW * 0.8);
                // Settled once it is near the top.
                expect(
                    Math.abs(await riseLeftAt(page, name, 0.1))
                ).toBeLessThan(0.1);
            });
        }
    });
}
