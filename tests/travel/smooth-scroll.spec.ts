import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/travel");
    await expect(page.getByTestId("travel-scene")).toBeVisible();
});

test("desktop wheel input scrolls natively and the branch follows", async ({
    page,
    isMobile
}) => {
    test.skip(isMobile, "Desktop wheel input only.");
    await page.mouse.move(400, 400);
    await page.evaluate(() => {
        window.addEventListener(
            "wheel",
            event => {
                requestAnimationFrame(() => {
                    document.documentElement.dataset.wheelPrevented = String(
                        event.defaultPrevented
                    );
                });
            },
            { once: true, passive: true, capture: true }
        );
    });
    await page.mouse.wheel(0, 100);
    await expect(page.locator("html")).toHaveAttribute(
        "data-wheel-prevented",
        "false"
    );
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(100);
    const branch = page.locator('[data-scene-layer="branch"]');
    // A passive scroll listener still lets the art lag a frame in WebKit.
    await expect(branch).toHaveCSS("animation-timeline", "scroll(root)");
    await expect
        .poll(() =>
            branch.evaluate(
                layer =>
                    new DOMMatrixReadOnly(getComputedStyle(layer).transform).m42
            )
        )
        .toBeCloseTo(-100, 0);
    await page.mouse.wheel(0, -100);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test("keyboard scrolling reaches the bottom and returns to the top", async ({
    page,
    isMobile
}) => {
    test.skip(isMobile, "Desktop keyboard input only.");
    await page.keyboard.press("End");
    await expect
        .poll(() =>
            page.evaluate(
                () =>
                    document.documentElement.scrollHeight -
                    innerHeight -
                    scrollY
            )
        )
        .toBeLessThan(2);
    await page.keyboard.press("Home");
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test("leaves zoom, sideways and history wheel gestures to the browser", async ({
    page,
    isMobile
}) => {
    test.skip(isMobile, "Desktop wheel input only.");
    const prevented = await page.evaluate(() =>
        [
            { deltaY: 0.25, ctrlKey: true },
            { deltaX: 80, deltaY: 0 },
            { deltaY: 100, altKey: true }
        ].map(init => {
            const event = new WheelEvent("wheel", {
                ...init,
                bubbles: true,
                cancelable: true
            });
            document.body.dispatchEvent(event);
            return event.defaultPrevented;
        })
    );
    expect(prevented).toEqual([false, false, false]);
});

test("reduced motion keeps native wheel scrolling", async ({
    page,
    isMobile
}) => {
    test.skip(isMobile, "Desktop wheel input only.");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.mouse.move(400, 400);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(300);
});

test("touch swipe scrolls the page", async ({ page, context, isMobile }) => {
    test.skip(!isMobile, "Phone layout only.");
    const session = await context.newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: 180, y: 650 }]
    });
    await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 180, y: 350 }]
    });
    await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: []
    });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
});
