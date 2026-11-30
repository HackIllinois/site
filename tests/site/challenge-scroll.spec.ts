import { expect, test } from "@playwright/test";

test("challenge animations allow native wheel scrolling", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/challenge");
    await expect(page.locator('[class*="revealArmed"]')).toHaveCount(1);

    await page.evaluate(() => {
        window.addEventListener(
            "wheel",
            event => {
                setTimeout(() => {
                    document.documentElement.dataset.wheelCanceled = String(
                        event.defaultPrevented
                    );
                }, 0);
            },
            { passive: true, once: true }
        );
    });
    const { width, height } = page.viewportSize()!;
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.wheel(0, 120);

    await expect(page.locator("html")).toHaveAttribute(
        "data-wheel-canceled",
        "false"
    );
    await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(0);
});
