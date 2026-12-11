import { expect, test } from "@playwright/test";

// The testimonials, the "Howdy Hackers" letter and the stats are text, not
// pictures of text, in both layouts: screen readers read them, the browser's
// font size and zoom apply, and find-in-page and translation work.

for (const [label, viewport] of [
    ["desktop", { width: 1440, height: 900 }],
    ["phone", { width: 390, height: 844 }]
] as const) {
    test.describe(`on a ${label}`, () => {
        test.use({ viewport });

        test("the testimonials and the letter are live text", async ({
            page
        }) => {
            await page.goto("/");
            for (const words of [
                "you can’t replicate in class",
                "HackIllinois made it feel welcoming",
                "combine software and hardware in a real project",
                "Howdy Hackers!",
                "— The HackIllinois Team"
            ]) {
                const text = page.getByText(words).filter({ visible: true });
                await text.scrollIntoViewIfNeeded();
                await expect(text).toBeVisible();
            }
        });

        test("the testimonials and the letter can be selected", async ({
            page
        }) => {
            await page.goto("/");
            for (const words of [
                "you can’t replicate in class",
                "HackIllinois made it feel welcoming",
                "combine software and hardware in a real project",
                "Howdy Hackers!"
            ]) {
                const text = page.getByText(words).filter({ visible: true });
                await text.scrollIntoViewIfNeeded();
                await page.waitForTimeout(1200);
                // Nothing (a lamp, a glow, a scene layer) sits over the words.
                expect(
                    await text.evaluate(el => {
                        const box = el.getBoundingClientRect();
                        const hit = document.elementFromPoint(
                            box.left + box.width / 2,
                            box.top + Math.min(box.height, 20) / 2
                        );
                        return !!hit && (el.contains(hit) || hit.contains(el));
                    })
                ).toBe(true);
            }
        });

        test("the stats are in the page text", async ({ page }) => {
            await page.goto("/");
            for (const stat of [
                "800+ hackers",
                "80 unique schools",
                "226 projects"
            ]) {
                await expect(
                    page.getByRole("listitem").filter({ hasText: stat })
                ).toHaveCount(1);
            }
        });

        test("no landing image carries their words", async ({ page }) => {
            await page.goto("/");
            const srcs = await page
                .locator("img")
                .evaluateAll(images =>
                    images.map(image => image.getAttribute("src") ?? "")
                );
            expect(
                srcs.filter(src => /testimonial-\d|howdy-note/.test(src))
            ).toEqual([]);
        });
    });
}
