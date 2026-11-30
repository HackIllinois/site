import { expect, test, type Page } from "@playwright/test";

// Back to front.
const planes = [
    "desert-sun",
    "desert-clouds",
    "desert-rocks-far",
    "desert-floor",
    "desert-rocks-near"
];
// The copy of the desert the visitor sees: the one behind the saloon.
const scene = '[class*="_exteriorDesert__"]';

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

test("the middle desert scrolls as separate depth planes", async ({ page }) => {
    await page.goto("/");
    for (const name of [...planes, "bg-desert-2"]) {
        await expect(
            page.locator(`${scene} img[src$="/${name}.webp"]`)
        ).toHaveCount(1);
    }

    const before = await planeOffsets(page, 0);
    const after = await planeOffsets(page, await beforePin(page));
    const moved = before.map((v, i) => after[i] - v);

    // Nearer planes rise faster than the sky as the page scrolls down, by
    // enough to read as depth: the near rock gains over an eighth of the
    // screen width on the sky before the saloon pins.
    for (const shift of moved) expect(shift).toBeLessThan(-5);
    const cq = await page.evaluate(() => window.innerWidth / 100);
    const [, , far, floor, near] = moved;
    expect(-near / cq).toBeGreaterThan(12);
    expect(Math.abs(far)).toBeLessThan(Math.abs(floor));
    expect(Math.abs(floor)).toBeLessThan(Math.abs(near));
});

test("the planes set off one after another, back to front", async ({
    page
}) => {
    await page.goto("/");
    const end = await beforePin(page);
    const rest = await planeOffsets(page, 0);
    // The first scroll position (in thirtieths of the way to the pin, since
    // phones reach it after only a few hundred px) at which each plane has
    // left its starting place.
    const start: (number | undefined)[] = planes.map(() => undefined);
    for (
        let k = 1, top = end / 30;
        k <= 30 && start.includes(undefined);
        k++, top = (end * k) / 30
    ) {
        const now = await planeOffsets(page, top);
        now.forEach((v, i) => {
            if (start[i] === undefined && Math.abs(v - rest[i]) > 2)
                start[i] = top;
        });
    }
    expect(start).not.toContain(undefined);
    const at = start as number[];
    for (let i = 1; i < at.length; i++) {
        expect(
            at[i],
            `${planes[i]} starts after ${planes[i - 1]}`
        ).toBeGreaterThan(at[i - 1]);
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
