import { expect, test } from "@playwright/test";

for (const width of [320, 390]) {
    test(`FAQ answers are readable and fit at ${width}px`, async ({
        page,
        isMobile
    }) => {
        test.skip(!isMobile, "The FAQ stacks only at phone width");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.setViewportSize({ width, height: 844 });
        await page.goto("/#faq");
        await expect(page.getByRole("timer")).toHaveText(/\d+:\d+:\d+:\d+/);
        const faq = page.getByRole("region", { name: "FAQ", exact: true });
        const first = faq.getByRole("button", {
            name: "Who is eligible to attend?"
        });
        const fifth = faq.getByRole("button", {
            name: "Will overnight hacking space be provided?"
        });
        const last = faq.getByRole("button", {
            name: "How can I get involved without attending as a hacker?"
        });
        await last.click();
        await expect(last).toHaveAttribute("aria-expanded", "true");
        const contact = faq.getByRole("link", {
            name: "judging@hackillinois.org"
        });
        await expect(contact).toHaveAttribute(
            "href",
            "mailto:judging@hackillinois.org"
        );
        expect(
            await contact.evaluate(el =>
                parseFloat(getComputedStyle(el).fontSize)
            )
        ).toBeGreaterThanOrEqual(16);
        expect(
            await faq
                .getByRole("heading", { name: "FAQ", exact: true })
                .evaluate(el => parseFloat(getComputedStyle(el).fontSize))
        ).toBeGreaterThanOrEqual(24);
        expect((await first.boundingBox())!.x).toBeCloseTo(
            (await fifth.boundingBox())!.x
        );
        expect(
            await contact.evaluate(el => {
                const answer = el.closest("[id^='answer-']")!;
                return answer.scrollWidth <= answer.clientWidth;
            })
        ).toBe(true);
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth)
        ).toBe(width);
    });
}
