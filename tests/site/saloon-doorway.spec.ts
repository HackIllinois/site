import { expect, test } from "@playwright/test";

const roomArtSelector =
    'img[src$="/bg-saloon-1.webp"], picture:has(source[srcset*="/bg-saloon-1.webp"]) img';

test("the saloon wall is continuous through the doorway and its scroll handoff", async ({
    page
}, testInfo) => {
    if (testInfo.project.name === "mobile") {
        await page.setViewportSize({ width: 820, height: 1180 });
    }
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const roomArt = page.locator(roomArtSelector);
    await expect(roomArt).toHaveCount(2);

    const walls = await roomArt.evaluateAll(images =>
        images.map(image => {
            const layer =
                image.closest("picture")?.parentElement ?? image.parentElement;
            const cover = getComputedStyle(layer!, "::after");
            return {
                color: cover.backgroundColor,
                height: parseFloat(cover.height),
                width: image.clientWidth
            };
        })
    );
    for (const wall of walls) {
        expect(wall.color).toBe("rgb(73, 30, 42)");
        expect(wall.height / wall.width).toBeCloseTo(120 / 1440, 3);
    }

    const lanterns = page.locator('img[src$="/hanging-light.webp"]');
    await expect(lanterns).toHaveCount(4);
    const mounts = await lanterns.evaluateAll(images =>
        images.map(image => {
            const lantern = image.parentElement!;
            const mount = getComputedStyle(lantern, "::before");
            const width = parseFloat(mount.width);
            const height = parseFloat(mount.height);
            const translation = new DOMMatrixReadOnly(
                mount.transform === "none" ? undefined : mount.transform
            );
            return {
                content: mount.content,
                background: mount.backgroundImage,
                width,
                tipX:
                    (parseFloat(mount.left) + translation.e + width / 2) /
                    lantern.clientWidth,
                tipY:
                    (parseFloat(mount.top) + translation.f + height / 2) /
                    lantern.clientHeight
            };
        })
    );
    for (const mount of mounts) {
        expect(mount.content).toBe('""');
        expect(mount.background).not.toBe("none");
        expect(mount.width).toBeGreaterThan(0);
        expect(mount.tipX).toBeCloseTo(0.5, 2);
        // The first link starts near the top of the shared 504px lantern art.
        expect(mount.tipY).toBeCloseTo(9 / 504, 2);
    }

    await page.waitForFunction(selector => {
        const zoomArt = document.querySelectorAll(selector)[1];
        return (
            zoomArt.getBoundingClientRect().width > zoomArt.clientWidth * 0.25
        );
    }, roomArtSelector);

    await page.locator('[class*="_doorTrack__"]').evaluate(async track => {
        const scene = track.firstElementChild as HTMLElement;
        const start = window.scrollY + track.getBoundingClientRect().top;
        const pin = track.clientHeight - scene.clientHeight;
        for (const progress of [0.15, 0.42, 0.72, 0.94, 0.999]) {
            window.scrollTo({
                top: start + pin * progress,
                behavior: "instant"
            });
            await new Promise(resolve =>
                requestAnimationFrame(() => requestAnimationFrame(resolve))
            );
        }
    });

    await expect
        .poll(() =>
            roomArt.evaluateAll(([inPage, duringZoom]) => {
                const room = inPage.getBoundingClientRect();
                const zoom = duringZoom.getBoundingClientRect();
                return Math.abs(room.top - zoom.top);
            })
        )
        .toBeLessThan(3);

    const room = (await roomArt.first().boundingBox())!;
    if (testInfo.project.name === "mobile") {
        // A portrait viewport keeps the top of the room in view at release.
        expect(Math.abs(room.y)).toBeLessThan(3);
    } else {
        // The desktop reference centers the viewport around the gallery row.
        const viewportHeight = await page.evaluate(() => window.innerHeight);
        const focalRow = (viewportHeight / 2 - room.y) / room.width;
        expect(focalRow).toBeGreaterThan(0.47);
        expect(focalRow).toBeLessThan(0.52);
    }
});
