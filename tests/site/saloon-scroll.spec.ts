import { expect, test } from "@playwright/test";

const roomArtSelector =
    'img[src$="/bg-saloon-1.webp"], picture:has(source[srcset*="/bg-saloon-1.webp"]) img';

test("the saloon zoom starts before the pin and carries into page scrolling", async ({
    page
}, testInfo) => {
    if (testInfo.project.name === "mobile") {
        // Phones use a separate camera; test this scene on a portrait tablet.
        await page.setViewportSize({ width: 820, height: 1180 });
    }
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const track = page.locator('[class*="_doorTrack__"]');
    const roomArt = page.locator(roomArtSelector);
    await expect(roomArt).toHaveCount(2);
    await expect
        .poll(() =>
            roomArt.nth(1).evaluate(image => {
                return image.getBoundingClientRect().width / image.clientWidth;
            })
        )
        .toBeGreaterThan(0.25);

    const samples = await track.evaluate(async (track, selector) => {
        const scene = track.firstElementChild as HTMLElement;
        const start = scrollY + track.getBoundingClientRect().top;
        const pin = track.clientHeight - scene.clientHeight;
        const [inPage, duringZoom] = document.querySelectorAll(selector);
        const facade = track.querySelector(
            'img[alt="The HackOutlaws saloon"]'
        )!;
        const positions = [
            -0.08 * pin,
            -0.01 * pin,
            ...Array.from({ length: 10 }, (_, i) => (i * pin) / 10),
            pin - 16,
            pin - 8,
            pin + 8,
            pin + 16,
            0.3 * pin
        ];
        const samples = [];
        for (const position of positions) {
            window.scrollTo({ top: start + position, behavior: "instant" });
            // Allow scroll, camera and the derived transforms to render.
            for (let frame = 0; frame < 4; frame++) {
                await new Promise(requestAnimationFrame);
            }
            const active = getComputedStyle(scene).visibility === "visible";
            const rect = (active ? duringZoom : inPage).getBoundingClientRect();
            const building = facade.getBoundingClientRect();
            // The doorway center sits at row 1105.5 of the 1561px facade.
            const doorY = building.top + (building.height * 1105.5) / 1561;
            samples.push({
                active,
                scale: rect.width / inPage.clientWidth,
                focalRow: ((doorY - rect.top) / rect.width) * 100,
                top: rect.top,
                y: scrollY
            });
        }
        return samples;
    }, roomArtSelector);

    expect.soft(samples[1].scale / samples[0].scale).toBeGreaterThan(1.02);
    const zoom = samples.slice(2, 12).map(sample => Math.log(sample.scale));
    const increments = zoom.slice(1).map((scale, i) => scale - zoom[i]);
    expect.soft(Math.min(...increments)).toBeGreaterThan(0.04);
    expect
        .soft(Math.max(...increments) / Math.min(...increments))
        .toBeLessThan(1.7);
    // Ticket 130: center the view lower on the gallery through the open doors.
    expect.soft(samples[7].focalRow).toBeGreaterThan(54);
    expect.soft(samples[7].focalRow).toBeLessThan(60);

    const exit = samples.slice(12, 16);
    expect(exit.map(sample => sample.active)).toEqual([
        true,
        true,
        false,
        false
    ]);
    for (let i = 1; i < exit.length; i++) {
        const movement = exit[i - 1].top - exit[i].top;
        expect.soft(movement).toBeCloseTo(exit[i].y - exit[i - 1].y, -1);
    }
    expect(samples.at(-1)).toEqual(samples[5]);
});
