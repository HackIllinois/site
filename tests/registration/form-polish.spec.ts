import {
    expect,
    test,
    type Locator,
    type Page,
    type TestInfo
} from "@playwright/test";

const personal = {
    firstName: "Test",
    lastName: "Applicant",
    age: "18",
    email: "test@example.com",
    phoneNumber: "2175550100"
};

async function mockApi(page: Page, saved: object, testInfo: TestInfo) {
    await page.route(
        /^https?:\/\/[^/]+\/(auth|registration)(\/|$)/,
        async route => {
            const request = route.request();
            const path = new URL(request.url()).pathname;
            if (path.startsWith("/registration/backgrounds/")) {
                await route.continue();
                return;
            }
            const headers = {
                "Access-Control-Allow-Origin": request.headers().origin || "*",
                "Access-Control-Allow-Credentials": "true"
            };
            if (request.method() === "OPTIONS") {
                await route.fulfill({ status: 204, headers });
                return;
            }
            let status = 200;
            let data: object = {};
            if (path === "/auth/token") data = { jwt: "browser-test-token" };
            else if (path === "/registration/status/") data = { alive: true };
            else if (path === "/registration/draft") {
                data = request.method() === "GET" ? saved : {};
            } else if (path === "/registration") {
                status = 404;
                data = { error: "NotFound" };
            }
            await route.fulfill({ status, headers, json: data });
        }
    );
    await page.context().addCookies([
        {
            name: "jwt",
            value: "browser-test-token",
            url: testInfo.project.use.baseURL || "http://127.0.0.1:3018"
        }
    ]);
}

const next = (page: Page, testInfo: TestInfo, desktopLabel: string) =>
    page.getByRole("button", {
        name: testInfo.project.name === "mobile" ? "NEXT" : desktopLabel,
        exact: true
    });

const placeholderStyle = (input: Locator) =>
    input.evaluate(el => {
        const field = el.closest(".MuiInputBase-root")!;
        const placeholder = getComputedStyle(el, "::placeholder");
        return {
            inset:
                el.getBoundingClientRect().left -
                field.getBoundingClientRect().left +
                parseFloat(getComputedStyle(el).paddingLeft),
            color: placeholder.color,
            opacity: placeholder.opacity
        };
    });

test("age and background placeholders align with text fields", async ({
    page
}, testInfo) => {
    const saved = { ...personal, age: "", firstName: "" };
    await mockApi(page, saved, testInfo);
    await page.goto("/register/general");
    const firstName = page.locator("input[name=firstName]");
    const textStyle = await placeholderStyle(firstName);
    const age = page.locator("#age input");
    await expect(age).toHaveValue("");
    expect(await placeholderStyle(age)).toEqual(textStyle);

    Object.assign(saved, personal);
    await page.reload();
    await expect(page).toHaveURL(/#background-information$/);

    for (const name of ["gender", "race", "country", "school"]) {
        const field = page.locator(`#${name} input`);
        await expect(field).toHaveAttribute("placeholder", "Select");
        expect(await placeholderStyle(field), `${name} placeholder`).toEqual(
            textStyle
        );
    }
});

test("registration keeps the shared navbar position and spacing below the horses", async ({
    page
}, testInfo) => {
    const isMobile = testInfo.project.name === "mobile";
    const banner = page.getByRole("banner");
    const logo = banner.getByRole("link", { name: "HackIllinois home" });
    await page.goto("/legal");
    await page.evaluate(() => document.fonts.ready);
    const sharedHeader = (await banner.boundingBox())!;
    const sharedLogo = (await logo.boundingBox())!;

    await mockApi(page, {}, testInfo);
    await page.goto("/register/general");
    const heading = page.getByRole("heading", { name: "Personal Details" });
    await expect(heading).toBeVisible();
    await expect(heading).toHaveCSS("-webkit-text-stroke-width", "0px");
    await expect(heading).toHaveCSS(
        "text-shadow",
        "rgba(97, 19, 13, 0.8) 0px 6px 0px"
    );
    await expect(heading).toHaveCSS("letter-spacing", "3px");

    const shade = page.locator("[data-registration-background-shade]");
    await expect(shade).toHaveCSS("background-color", "rgb(138, 49, 15)");
    await expect(shade).toHaveCSS("opacity", "0.65");

    await page.evaluate(() => document.fonts.ready);
    const header = (await banner.boundingBox())!;
    expect((await logo.boundingBox())!.y).toBeCloseTo(sharedLogo.y, 0);
    expect(header.height).toBeCloseTo(sharedHeader.height, 0);
    const progress = page.getByRole("navigation", {
        name: "Registration progress"
    });
    const currentStep = progress.locator('[aria-current="step"]');
    await expect(currentStep).toHaveText("Personal Details");
    const firstStep = (await currentStep.boundingBox())!;
    expect(firstStep.y - (header.y + header.height)).toBeGreaterThan(40);
    expect(firstStep.y).toBeLessThan(isMobile ? 136 : 152);
    const progressBox = (await progress.boundingBox())!;
    const title = (await heading.boundingBox())!;
    expect(title.y - (progressBox.y + progressBox.height)).toBeCloseTo(
        isMobile ? 40 : 56,
        0
    );
    const lastHorse = (await progress
        .getByRole("listitem")
        .filter({ hasText: "Confirmation" })
        .locator("svg")
        .boundingBox())!;
    const viewportWidth = page.viewportSize()!.width;
    expect(lastHorse.x + lastHorse.width).toBeLessThanOrEqual(viewportWidth);
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(viewportWidth);

    if (isMobile) {
        const toggle = banner.getByRole("button", { name: /menu$/ });
        await toggle.click();
        const menu = banner.getByRole("navigation", {
            name: "Main navigation"
        });
        await expect(menu).toBeVisible();
        const toggleBox = (await toggle.boundingBox())!;
        expect((await menu.boundingBox())!.y).toBeGreaterThanOrEqual(
            toggleBox.y + toggleBox.height
        );
        await page.keyboard.press("Escape");
        await expect(menu).toBeHidden();
        await expect(toggle).toBeFocused();
    }
});

test("Personal Details has no email field when resuming a draft", async ({
    page
}, testInfo) => {
    await mockApi(page, { ...personal, age: "" }, testInfo);
    await page.goto("/register/general");
    await expect(
        page.getByRole("heading", { name: "Personal Details" })
    ).toBeVisible();
    await expect(
        page.locator('input[type="email"], input[name="email"]')
    ).toHaveCount(0);
    await expect(page.locator("input[name=firstName]")).toHaveValue(
        personal.firstName
    );
});

test("phone number only accepts and formats phone numbers", async ({
    page
}, testInfo) => {
    await mockApi(page, {}, testInfo);
    await page.goto("/register/general");
    const phone = page.locator("input[name=phoneNumber]");

    await phone.pressSequentially("82382308023aa");
    await expect(phone).toHaveValue("(823) 823-0802");

    // Deleting back through the punctuation never gets stuck.
    for (let i = 0; i < 14; i++) await phone.press("Backspace");
    await expect(phone).toHaveValue("");

    await phone.pressSequentially("+44 20 7946 0958 ext");
    await expect(phone).toHaveValue("+442079460958");

    await phone.fill("21755");
    await next(page, testInfo, "BACKGROUND").click();
    await expect(page.getByText("Enter a valid phone number")).toBeVisible();
});

test("error text stays readable on the scene art", async ({
    page
}, testInfo) => {
    await mockApi(page, {}, testInfo);
    await page.goto("/register/general");
    await next(page, testInfo, "BACKGROUND").click();

    const error = page.getByText("Phone number is required");
    await expect(error).toBeVisible();
    await expect(error).toHaveCSS("color", "rgb(255, 168, 160)");
});

test("school search lists each match once and closes with an animation", async ({
    page
}, testInfo) => {
    await mockApi(page, personal, testInfo);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#background-information$/);

    const school = page.locator("#school input");
    const options = page.getByRole("option");

    await school.click();
    await school.pressSequentially("augustana");
    await expect(options).toHaveText(["Augustana College"]);

    // Narrowing the search must not leave rows from the last one behind.
    await school.fill("");
    await school.pressSequentially("stanf");
    await expect(options).toHaveText(["Stanford University"]);

    // The list stays mounted while it animates out, then goes away.
    await options.first().click();
    await expect(school).toHaveValue("Stanford University");
    await expect(page.getByRole("listbox")).toHaveCount(1);
    await expect(page.getByRole("listbox")).toHaveCount(0);
});

test("going back a step crossfades the background", async ({
    page
}, testInfo) => {
    await mockApi(page, personal, testInfo);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#background-information$/);

    const background = (id: string) =>
        page.locator(`picture:has(img[src$="/${id}-1280.webp"])`);
    const opacity = (id: string) =>
        background(id).evaluate(el => Number(getComputedStyle(el).opacity));

    await expect.poll(() => opacity("canyon_background_info")).toBe(1);
    // Visit the first step once so its art is cached, then come back.
    await page
        .getByRole("button", {
            name: testInfo.project.name === "mobile" ? "BACK" : "PERSONAL",
            exact: true
        })
        .click();
    await expect.poll(() => opacity("personal_info")).toBe(1);
    await next(page, testInfo, "BACKGROUND").click();
    await expect.poll(() => opacity("canyon_background_info")).toBe(1);

    await page
        .getByRole("button", {
            name: testInfo.project.name === "mobile" ? "BACK" : "PERSONAL",
            exact: true
        })
        .click();
    // Sample every frame of the handoff: the incoming art has to pass
    // through partial opacity instead of cutting straight to 1.
    const samples = await page.evaluate(
        () =>
            new Promise<number[]>(resolve => {
                const seen: number[] = [];
                const started = performance.now();
                const tick = () => {
                    const el = document.querySelector(
                        'picture:has(img[src$="/personal_info-1280.webp"])'
                    );
                    if (el) seen.push(Number(getComputedStyle(el).opacity));
                    if (performance.now() - started < 600) {
                        requestAnimationFrame(tick);
                    } else resolve(seen);
                };
                tick();
            })
    );
    expect(samples.some(value => value > 0 && value < 1)).toBe(true);
    expect(samples[samples.length - 1]).toBe(1);
});
