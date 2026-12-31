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
