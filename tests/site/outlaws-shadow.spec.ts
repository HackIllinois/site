import { expect, type Locator, type Page, test } from "@playwright/test";

// The HackOutlaws page lays a fixed window shadow over the saloon on
// desktop. It must sit under the navbar and stay off the footer: neither may
// look darker with the shadow than without it.

test.use({ viewport: { width: 1440, height: 900 } });

const HIDE_SHADOW = "body::after { display: none !important; }";

/** Mean brightness (0-255) of a screenshot of `target`. */
async function brightness(page: Page, target: Locator) {
    const png = await target.screenshot({ animations: "disabled" });
    return page.evaluate(async b64 => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4)
            sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
        return sum / (d.length / 4);
    }, png.toString("base64"));
}

/** Brightness of `target` with the shadow on, then with it hidden. */
async function withAndWithout(page: Page, target: Locator) {
    const on = await brightness(page, target);
    const style = await page.addStyleTag({ content: HIDE_SHADOW });
    const off = await brightness(page, target);
    await style.evaluate(el => el.parentNode?.removeChild(el));
    return { on, off };
}

test("the window shadow does not darken the navbar", async ({ page }) => {
    await page.goto("/challenge");
    await page.waitForLoadState("networkidle");
    // The shadow is actually there on this page.
    const shadow = await page.evaluate(
        () => getComputedStyle(document.body, "::after").backgroundImage
    );
    expect(shadow).toContain("window-shadow");

    const button = page
        .getByRole("banner")
        .getByRole("link", { name: "HackOutlaws", exact: true })
        .first();
    const { on, off } = await withAndWithout(page, button);
    expect(on).toBeGreaterThan(off * 0.97);
});

test("the window shadow does not darken the footer", async ({ page }) => {
    await page.goto("/challenge");
    await page.waitForLoadState("networkidle");
    await page.evaluate(() =>
        window.scrollTo(0, document.documentElement.scrollHeight)
    );
    await page.waitForTimeout(500);
    const footer = page.locator("#site-footer");
    await expect(footer).toBeInViewport();
    const { on, off } = await withAndWithout(page, footer);
    expect(on).toBeGreaterThan(off * 0.97);
});
