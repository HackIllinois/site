import { expect, test } from "@playwright/test";
import { socials } from "../../modules/FooterData";

test("landing social controls have visible icons and usable hit areas", async ({
    page
}) => {
    await page.goto("/");
    const links = page
        .getByRole("navigation", { name: "HackIllinois social links" })
        .getByRole("link");
    const order = [
        "Instagram",
        "Facebook",
        "LinkedIn",
        "Github",
        "Email",
        "TikTok"
    ];
    await expect(links).toHaveCount(order.length);

    for (const [index, name] of order.entries()) {
        const link = links.nth(index);
        await expect(link).toHaveAccessibleName(name);
        await expect(link).toHaveAttribute(
            "href",
            socials.find(social => social.name === name)!.url
        );
        await expect(link.locator("img")).toBeVisible();
        const box = (await link.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
    }

    await links.first().focus();
    await page.keyboard.press("Tab");
    await expect(links.nth(1)).toBeFocused();
    await expect(links.nth(1)).toHaveCSS("outline-style", "solid");
});
