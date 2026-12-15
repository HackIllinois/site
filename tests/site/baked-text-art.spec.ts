import { expect, test } from "@playwright/test";

// The testimonials and the "Howdy Hackers" letter are painted with their text
// baked in, so they must be drawn at the screen's real pixel density to read
// sharply. Each screen downloads only the size it needs.

const testimonials = [
    "testimonial-1",
    "testimonial-2",
    "testimonial-3",
    "howdy-note"
];

async function chosenFiles(page: import("@playwright/test").Page) {
    await page.goto("/");
    const files = [];
    for (const name of testimonials) {
        const image = page.locator(`img[src$="/${name}.webp"]`);
        await image.scrollIntoViewIfNeeded();
        await expect
            .poll(() => image.evaluate(el => (el as HTMLImageElement).complete))
            .toBe(true);
        files.push(
            await image.evaluate(el =>
                new URL((el as HTMLImageElement).currentSrc).pathname
                    .split("/")
                    .pop()
            )
        );
    }
    return files;
}

test.describe("on a retina desktop", () => {
    test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

    test("baked-text art uses the 2x files", async ({ page }) => {
        expect(await chosenFiles(page)).toEqual(
            testimonials.map(name => `${name}-2x.webp`)
        );
    });
});

test.describe("on a standard desktop", () => {
    test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

    test("baked-text art uses the 1x files", async ({ page }) => {
        expect(await chosenFiles(page)).toEqual(
            testimonials.map(name => `${name}.webp`)
        );
    });
});

test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });

    test("baked-text art never downloads the 2x files", async ({ page }) => {
        expect(await chosenFiles(page)).toEqual(
            testimonials.map(name => `${name}.webp`)
        );
    });
});

test("the Job Board uses the sign painted into the room", async ({ page }) => {
    await page.goto("/job-board");

    const room = page.locator(
        'main picture img[src="/job-board/jobs-room.webp"]'
    );
    await expect(room).toBeVisible();
    await expect
        .poll(() =>
            room.evaluate(img => (img as HTMLImageElement).naturalWidth)
        )
        .toBeGreaterThan(0);
    await expect(
        page.locator('img[src$="/job-board/title-sign.webp"]')
    ).toHaveCount(0);
    await expect(
        page.getByRole("heading", { name: "Job Board", level: 1 })
    ).toHaveCount(1);
});

test("the Job Board search stays on the top plank as the window gets taller", async ({
    page,
    isMobile
}) => {
    const width = isMobile ? 390 : 1000;
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/job-board");
    const search = page.getByRole("searchbox", { name: "Search job postings" });
    await expect(search).toBeVisible();
    const before = await search.boundingBox();

    await page.setViewportSize({ width, height: 1600 });
    const after = await search.boundingBox();
    const room = await page.locator("main picture img").boundingBox();
    expect(after!.y).toBeCloseTo(before!.y, 0);
    expect(after!.y + after!.height / 2).toBeLessThan(
        room!.y + room!.height / 3
    );
});
