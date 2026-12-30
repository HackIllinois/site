import { expect, test } from "@playwright/test";

test("cached backgrounds follow repeated Back and Next navigation", async ({
    page
}, testInfo) => {
    await page.route(
        /^https?:\/\/[^/]+\/(auth|registration)(\/|$)/,
        async route => {
            const path = new URL(route.request().url()).pathname;
            if (path.startsWith("/registration/backgrounds/")) {
                await route.continue();
                return;
            }
            const headers = {
                "Access-Control-Allow-Origin":
                    route.request().headers().origin || "*",
                "Access-Control-Allow-Credentials": "true"
            };
            if (route.request().method() === "OPTIONS") {
                await route.fulfill({ status: 204, headers });
                return;
            }
            let status = 200;
            let data: object = {};
            if (path === "/auth/token") data = { jwt: "browser-test-token" };
            else if (path === "/registration/status/") data = { alive: true };
            else if (
                path === "/registration/draft" &&
                route.request().method() === "GET"
            ) {
                data = {
                    firstName: "Test",
                    lastName: "Applicant",
                    age: "18",
                    email: "test@example.com",
                    phoneNumber: "2175550100"
                };
            } else if (path === "/registration") {
                status = 404;
                data = { error: "NotFound" };
            }
            await route.fulfill({ status, headers, json: data });
        }
    );
    const baseURL = testInfo.project.use.baseURL || "http://127.0.0.1:3018";
    await page.context().addCookies([
        {
            name: "jwt",
            value: "browser-test-token",
            url: baseURL
        }
    ]);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#background-information$/);
    const background = (id: string) =>
        page.locator(`picture:has(img[src$="/${id}-1280.webp"])`);
    const shade = page.locator("[data-registration-background-shade]");
    const visibleBackground = async (id: string) => {
        await expect(background(id)).toHaveCount(1);
        await expect
            .poll(() =>
                background(id).evaluate(el =>
                    Number(getComputedStyle(el).opacity)
                )
            )
            .toBeGreaterThan(0.99);
    };
    await visibleBackground("canyon_background_info");
    await expect(shade).toHaveCSS("background-color", "rgb(111, 18, 77)");
    await expect(shade).toHaveCSS("opacity", "0.65");
    const pageTitle = page.getByRole("heading", {
        name: "BACKGROUND INFO"
    });
    await expect(pageTitle).toHaveCSS(
        "text-shadow",
        "rgba(81, 11, 62, 0.8) 0px 6px 0px"
    );
    await expect(pageTitle).toHaveCSS("font-size", "40px");
    await expect(pageTitle).toHaveCSS("font-weight", "400");
    const horseLabel = page
        .locator(".MuiStepLabel-label")
        .filter({ hasText: "Background Information" });
    await expect(horseLabel).toHaveCSS("font-size", "12px");
    await expect(horseLabel).toHaveCSS("font-weight", "400");
    await expect
        .poll(() => horseLabel.evaluate(el => getComputedStyle(el).fontFamily))
        .toContain("Inter");
    const question = page
        .locator(".MuiFormLabel-root")
        .filter({ hasText: /^Gender/ });
    await expect(question).toHaveCSS("font-size", "20px");
    await expect(question).toHaveCSS("font-weight", "400");
    await expect
        .poll(() => question.evaluate(el => getComputedStyle(el).fontFamily))
        .toContain("Manrope");
    const disclaimer = page.getByText("Select all that apply", { exact: true });
    await expect(disclaimer).toHaveCSS("font-size", "16px");
    await expect(disclaimer).toHaveCSS("font-weight", "400");
    await expect
        .poll(() => disclaimer.evaluate(el => getComputedStyle(el).fontFamily))
        .toContain("Manrope");
    for (let visit = 0; visit < 3; visit++) {
        await page
            .getByRole("button", {
                name: testInfo.project.name === "mobile" ? "BACK" : "PERSONAL",
                exact: true
            })
            .click();
        await expect(page).toHaveURL(/#personal-information$/);
        await visibleBackground("personal_info");
        await expect(shade).toHaveCSS("background-color", "rgb(138, 49, 15)");
        await expect(shade).toHaveCSS("opacity", "0.65");
        await expect(
            page.getByRole("heading", { name: "PERSONAL DETAILS" })
        ).toHaveCSS("text-shadow", "rgba(97, 19, 13, 0.8) 0px 6px 0px");
        const firstNameLabel = page.getByText("First Name", { exact: true });
        await expect(firstNameLabel).toHaveCSS("color", "rgb(255, 255, 255)");
        await expect(firstNameLabel).toHaveCSS("font-size", "20px");
        await expect(firstNameLabel).toHaveCSS("font-weight", "400");
        await expect
            .poll(() =>
                firstNameLabel.evaluate(el => getComputedStyle(el).fontFamily)
            )
            .toContain("Manrope");
        await expect
            .poll(() =>
                background("canyon_background_info")
                    .locator("img")
                    .evaluate(img => (img as HTMLImageElement).complete)
            )
            .toBe(true);
        await page
            .getByRole("button", {
                name:
                    testInfo.project.name === "mobile" ? "NEXT" : "BACKGROUND",
                exact: true
            })
            .click();
        await expect(page).toHaveURL(/#background-information$/);
        await visibleBackground("canyon_background_info");
        await expect(shade).toHaveCSS("background-color", "rgb(111, 18, 77)");
    }
});
