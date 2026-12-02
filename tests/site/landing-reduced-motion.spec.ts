import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("a direct FAQ visit survives reduced-motion hydration", async ({
    page
}) => {
    const hydrationErrors: string[] = [];
    page.on("pageerror", error => {
        if (/hydrat|minified react error #418/i.test(error.message))
            hydrationErrors.push(error.message);
    });

    await page.goto("/#faq", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("timer")).toHaveText(/\d+:\d+:\d+:\d+/);
    expect(hydrationErrors).toEqual([]);

    const faq = page.getByRole("region", { name: "FAQ", exact: true });
    await expect(faq).toBeInViewport();
    const header = await page.locator("header").boundingBox();
    const section = await faq.boundingBox();
    expect(section!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 1);
});

test("the reduced-motion saloon wall waits for the entrance fade", async ({
    page
}) => {
    await page.goto("/");
    await expect(page.getByRole("timer")).toHaveText(/\d+:\d+:\d+:\d+/);

    const track = page.locator('[class*="_doorTrack__"]');
    const wall = track.locator('[class*="_interiorFill__"]');
    await expect(wall).toHaveCSS("visibility", "hidden");

    for (const [progress, visibility] of [
        [0.2, "hidden"],
        [0.45, "visible"],
        [0.8, "visible"],
        [1.02, "hidden"],
        [0, "hidden"]
    ] as const) {
        await track.evaluate((element, progress) => {
            const scene = element.firstElementChild as HTMLElement;
            const top = scrollY + element.getBoundingClientRect().top;
            const pin = element.clientHeight - scene.clientHeight;
            window.scrollTo(0, top + pin * progress);
        }, progress);
        await expect(wall).toHaveCSS("visibility", visibility);
    }
});
