import { expect, test } from "@playwright/test";
import { socials } from "../../modules/FooterData";

test("landing updates reflow into the viewport with visible, usable controls", async ({
    page,
    isMobile
}) => {
    // 360 CSS pixels is also a 1440px desktop window at 400% browser zoom.
    if (!isMobile) await page.setViewportSize({ width: 360, height: 225 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const updates = page.getByRole("region", {
        name: "Stay up-to-date with HackIllinois!"
    });
    const nav = updates.getByRole("navigation", {
        name: "HackIllinois social links"
    });
    const links = nav.getByRole("link");
    await expect(links).toHaveCount(socials.length);
    for (const { name, url, image } of socials) {
        const link = nav.getByRole("link", { name, exact: true });
        await expect(link).toHaveAttribute("href", url);
        await expect(link.locator("img")).toHaveAttribute("src", image);
        await expect(link.locator("img")).toBeVisible();
        expect((await link.boundingBox())!.width).toBeGreaterThanOrEqual(44);
        await link.click({ trial: true });
    }

    const email = updates.getByLabel(
        "Sign up for the newsletter to get updates!"
    );
    await expect(email).toHaveCSS("font-size", "16px");
    await expect(email).toHaveAttribute("placeholder", "Email");
    expect(
        await email.evaluate(
            input => getComputedStyle(input, "::placeholder").color
        )
    ).toBe("rgb(122, 122, 122)");
    await email.fill("browser-qa@example.com");
    await expect(
        updates.getByRole("button", { name: "Subscribe" })
    ).toBeEnabled();

    const faq = page.getByRole("region", { name: "FAQ", exact: true });
    const lastQuestion = faq.getByRole("button").last();
    await expect(lastQuestion).toHaveCSS("font-size", "16px");
    await page.keyboard.press("Tab");
    await lastQuestion.focus();
    await expect(lastQuestion).toHaveCSS("outline-width", "3px");
    await lastQuestion.press("Space");
    await expect(lastQuestion).toHaveAttribute("aria-expanded", "true");
    const answer = faq.getByRole("link", { name: "judging@hackillinois.org" });
    await expect(answer).toBeVisible();
    await answer.scrollIntoViewIfNeeded();
    const answerBox = (await answer.boundingBox())!;
    const cart = page.getByRole("img", {
        name: "Three HackIllinois characters riding in a minecart"
    });
    expect(answerBox.x).toBeGreaterThanOrEqual(0);
    expect(answerBox.y + answerBox.height).toBeLessThan(
        (await cart.boundingBox())!.y
    );
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(page.viewportSize()!.width);
});
