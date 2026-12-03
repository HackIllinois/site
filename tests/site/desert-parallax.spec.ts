import { expect, test, type Page } from "@playwright/test";

// Back to front. The rock wall in front of them ("mountains") is the nearest.
const planes = [
    "desert-sun",
    "desert-clouds",
    "desert-rocks-far",
    "desert-floor",
    "desert-rocks-near",
    "rocks-behind-building"
];
// The copy of the desert the visitor sees: the one behind the saloon.
const scene = '[class*="_exteriorBackdrop__"]';

/** Furthest scroll before the saloon entrance pins (and its camera zooms). */
const beforePin = (page: Page) =>
    page.evaluate(() => {
        const track = document.querySelector('[class*="_doorTrack__"]')!;
        return Math.min(
            2000,
            track.getBoundingClientRect().top + window.scrollY - 5
        );
    });

/** Each plane's top minus the sky's top, in px, once the scroll settles. */
async function planeOffsets(page: Page, scrollTop: number) {
    await page.evaluate(
        top => window.scrollTo({ top, behavior: "instant" }),
        scrollTop
    );
    const read = () =>
        page.evaluate(
            ({ scene, planes }) => {
                const root = document.querySelector(scene)!;
                const top = (name: string) =>
                    root
                        .querySelector(`img[src$="/${name}.webp"]`)!
                        .getBoundingClientRect().top;
                const sky = top("bg-desert-2");
                return planes.map(name => top(name) - sky);
            },
            { scene, planes }
        );
    // The scroll is smoothed by a spring; wait until it stops moving.
    let last = await read();
    for (;;) {
        await page.waitForTimeout(250);
        const next = await read();
        if (next.every((v, i) => Math.abs(v - last[i]) < 0.5)) return next;
        last = next;
    }
}

test("farther planes lag further behind the scroll", async ({ page }) => {
    await page.goto("/");
    for (const name of [...planes, "bg-desert-2"]) {
        await expect(
            page.locator(`${scene} img[src$="/${name}.webp"]`)
        ).toHaveCount(1);
    }

    const before = await planeOffsets(page, 0);
    const after = await planeOffsets(page, await beforePin(page));
    // How far each plane sank against the sky (which scrolls with the page).
    const lag = before.map((v, i) => after[i] - v);

    // Real depth: the farther back, the slower on screen. Each plane lags
    // more than the one in front of it.
    for (let i = 1; i < lag.length; i++) {
        expect(
            lag[i - 1],
            `${planes[i - 1]} lags more than ${planes[i]}`
        ).toBeGreaterThan(lag[i] + 2);
    }
    // By enough to read as depth: the sun falls behind the near rock by over
    // a quarter of the screen width before the saloon pins.
    const cq = await page.evaluate(() => window.innerWidth / 100);
    expect((lag[0] - lag[4]) / cq).toBeGreaterThan(25);
});

test("the foreground rock wall rises faster than the saloon during the approach", async ({
    page
}) => {
    await page.goto("/");
    const pin = await page
        .locator('[class*="_doorTrack__"]')
        .evaluate(el => el.getBoundingClientRect().top + scrollY);
    const relativeTop = async (fraction: number) => {
        await planeOffsets(page, pin * fraction);
        const wall = await page
            .locator(`${scene} img[src$="/rocks-behind-building.webp"]`)
            .boundingBox();
        const facade = await page
            .locator('img[src$="/saloon-facade.webp"]')
            .boundingBox();
        return wall!.y - facade!.y;
    };
    const start = await relativeTop(0.45);
    const end = await relativeTop(0.75);
    // Over this approach the rocks should gain visibly on the saloon.
    expect(start - end).toBeGreaterThan(pin * 0.3 * 0.08);
});

/** Each desert plane's own vertical move (its translateY), settled. Unlike
 * the on-screen offsets, this ignores the camera scaling the backdrop. */
async function ownMoves(page: Page, scrollTop: number) {
    await planeOffsets(page, scrollTop);
    return page.evaluate(
        ({ scene, planes }) => {
            const root = document.querySelector(scene)!;
            return planes.map(
                name =>
                    new DOMMatrix(
                        getComputedStyle(
                            root.querySelector(`img[src$="/${name}.webp"]`)!
                                .parentElement!
                        ).transform
                    ).m42
            );
        },
        { scene, planes: planes.slice(0, 5) }
    );
}

test("the planes move together, steadily with the scroll", async ({ page }) => {
    await page.goto("/");
    const end = await beforePin(page);
    const rest = await ownMoves(page, 0);
    const last = await ownMoves(page, end);
    // The five desert planes are always the same share of the way through
    // their travel: none starts or stops before the others.
    for (const f of [0.5, 0.65, 0.8]) {
        const now = await ownMoves(page, end * f);
        const share = now.map((v, i) => (v - rest[i]) / (last[i] - rest[i]));
        expect(
            Math.max(...share) - Math.min(...share),
            `shares at ${f}: ${share.map(v => v.toFixed(2)).join(" ")}`
        ).toBeLessThan(0.05);
    }
});

test("the crow perches on the top-left of the HackOutlaws sign", async ({
    page
}) => {
    await page.goto("/");
    const building = page.locator('[class*="_building__"]');
    const crow = building.locator('img[src$="/crow.webp"]');
    await expect(crow).toHaveCount(1);

    const facade = (await building
        .locator('img[src$="/saloon-facade.webp"]')
        .boundingBox())!;
    const bird = (await crow.boundingBox())!;
    // The sign's left shoulder is x 655-735, top y 166, in the 1969 x 1561
    // facade art.
    const x = ((bird.x + bird.width / 2 - facade.x) / facade.width) * 1969;
    const feet = ((bird.y + bird.height - facade.y) / facade.height) * 1561;
    expect(x).toBeGreaterThan(655);
    expect(x).toBeLessThan(735);
    expect(feet).toBeGreaterThan(160);
    expect(feet).toBeLessThan(180);
});

test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("the desert planes stay still", async ({ page }) => {
        await page.goto("/");
        const before = await planeOffsets(page, 0);
        const after = await planeOffsets(page, await beforePin(page));
        for (const [i, v] of before.entries()) {
            expect(Math.abs(after[i] - v)).toBeLessThan(1);
        }
    });
});
