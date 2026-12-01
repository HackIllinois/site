import { expect, test } from "@playwright/test";

test("requests the visible homepage artwork without preloading the other layout (ticket 131)", async ({
    page,
    isMobile
}) => {
    const requested: string[] = [];
    page.on("request", request => {
        requested.push(new URL(request.url()).pathname);
    });

    await page.goto("/");
    const hiddenArtwork = isMobile
        ? /\/(desktop-sign(?:-small|-2x)?|(?:bg-desert-[12]|bg-saloon-[12]|saloon-facade|rocks-behind-building|bartender)(?:-small)?)\.webp$/
        : /\/landing\/mobile\/ext-(sky|sign)\.webp$/;
    expect(requested.filter(path => hiddenArtwork.test(path))).toEqual([]);

    const artwork = isMobile
        ? ["/ext-sky.webp", "/ext-sign.webp"]
        : ["/bg-desert-1.webp", "/desktop-sign.webp"];

    for (const file of artwork) {
        const image = page
            .locator(
                `img[src$="${file}"], picture:has(source[srcset*="${file}"]) img`
            )
            .first();
        await expect(image).toHaveAttribute("fetchpriority", "high");
        await expect
            .poll(() =>
                image.evaluate((img, file) => {
                    const { currentSrc, naturalWidth } =
                        img as HTMLImageElement;
                    return currentSrc.endsWith(file) && naturalWidth > 0;
                }, file)
            )
            .toBe(true);
    }

    if (isMobile) {
        const roomBehindTheDoor = page.locator('[class*="_sceneRoom__"]');
        await expect(roomBehindTheDoor).toBeHidden();
        await page.locator('[class*="_exteriorTrack__"]').evaluate(track => {
            const top = track.getBoundingClientRect().top + scrollY;
            window.scrollTo(0, top + track.clientWidth * 3);
        });
        await expect(roomBehindTheDoor).toBeVisible();
    }
});
