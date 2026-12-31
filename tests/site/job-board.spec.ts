import { expect, test } from "@playwright/test";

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
