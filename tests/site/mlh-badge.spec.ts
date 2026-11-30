import { expect, test } from "@playwright/test";

test("the 2027 MLH badge is visible and opens the season schedule", async ({
    page,
    isMobile
}) => {
    await page.goto("/");
    const badge = page.getByRole("link", {
        name: "Major League Hacking 2027 Hackathon Season"
    });
    await expect(badge).toBeInViewport({ ratio: 1 });
    await expect
        .poll(() =>
            badge
                .getByRole("img")
                .evaluate(
                    image =>
                        image instanceof HTMLImageElement &&
                        image.naturalWidth > 0
                )
        )
        .toBe(true);

    const schedule = "https://www.mlh.com/na";
    await page
        .context()
        .route(`${schedule}?*`, route => route.fulfill({ body: "MLH 2027" }));
    const [popup] = await Promise.all([
        page.waitForEvent("popup"),
        isMobile ? badge.tap() : badge.press("Enter")
    ]);
    await expect(popup).toHaveURL(
        `${schedule}?utm_source=na-hackathon&utm_medium=TrustBadge&utm_campaign=2027-season&utm_content=black`
    );
});
