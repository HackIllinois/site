import { expect, test } from "@playwright/test";

test("Sponsors notice fits on arrival to the section (ticket 121)", async ({
    page,
    isMobile
}) => {
    await page.setViewportSize(
        isMobile ? { width: 390, height: 420 } : { width: 1440, height: 740 }
    );
    await page.goto("/#sponsors");

    const section = page.getByRole("region", { name: "Sponsors", exact: true });
    const notice = section
        .getByText("Coming Soon!", { exact: true })
        .locator("..");
    await page.evaluate(() => document.fonts.ready);
    await expect(notice).toBeInViewport({ ratio: 1 });
    await expect(
        section.getByRole("link", { name: "contact@hackillinois.org" })
    ).toHaveAttribute("href", "mailto:contact@hackillinois.org");

    const noticeBox = (await notice.boundingBox())!;
    const headerBox = (await page.locator("header").boundingBox())!;
    const headerBottom = headerBox.y + headerBox.height;
    expect(noticeBox.y).toBeGreaterThan(headerBottom);
    if (!isMobile) {
        const viewportMiddle = (headerBottom + page.viewportSize()!.height) / 2;
        const noticeMiddle = noticeBox.y + noticeBox.height / 2;
        expect(Math.abs(noticeMiddle - viewportMiddle)).toBeLessThanOrEqual(12);
    }
});
