import { expect, test } from "@playwright/test";

// The section headings, the stats, the testimonials and the "Howdy Hackers"
// letter are text, not pictures of text, in both layouts: screen readers
// read them, and find-in-page and translation work.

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

        test("the section headings are visible headings", async ({ page }) => {
            await page.goto("/");
            for (const name of [
                /Introducing… HackOutlaws/,
                /Last year we had/,
                /Hear from the Hackers/,
                /^Sponsors$/,
                /^FAQ$/
            ]) {
                const heading = page.getByRole("heading", { level: 2, name });
                await expect(heading).toHaveCount(1);
                await heading.scrollIntoViewIfNeeded();
                await expect(heading).toBeVisible();
            }
        });

        test("the stats are visible text", async ({ page }) => {
            await page.goto("/");
            for (const stat of [
                "800+ hackers",
                "80 unique schools",
                "226 projects"
            ]) {
                const item = page
                    .getByRole("listitem")
                    .filter({ hasText: stat });
                await expect(item).toHaveCount(1);
                await item.scrollIntoViewIfNeeded();
                await expect(item).toBeVisible();
            }
        });

        test("the saloon's Learn more link shows its label", async ({
            page
        }) => {
            await page.goto("/");
            const link = page
                .getByRole("link", { name: "Learn more about HackOutlaws" })
                .filter({ visible: true });
            await expect(link).toHaveText(/learn more/i);
        });

        test("the marquee sign's words are visible text", async ({ page }) => {
            await page.goto("/");
            const name = page.getByRole("heading", { level: 1 });
            await expect(name).toHaveCount(1);
            await expect(name).toHaveText(
                "HackIllinois 2027: Forge Your Frontier"
            );
            await expect(name).toBeVisible();
            for (const words of [
                /Registration Deadlines:\s*Priority: January 15th\s*Regular: January 29th/,
                /February\s*26th–28th,\s*University of Illinois\s*Urbana-Champaign/
            ]) {
                const text = page.getByText(words);
                await expect(text).toHaveCount(1);
                await expect(text).toBeVisible();
            }
            const apply = page
                .getByRole("link", { name: "Apply Now for HackIllinois 2027" })
                .filter({ visible: true });
            await expect(apply).toHaveText("Apply Now");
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
