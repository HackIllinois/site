import { expect, test } from "@playwright/test";

test("landing copy is available as text with artwork blocked", async ({
    page
}) => {
    await page.route("**/landing/frontier/**", route => route.abort());
    await page.goto("/");
    const main = page.getByRole("main");
    const stories = main.getByRole("region", { name: "Hear from the Hackers" });
    await expect(
        main.getByRole("heading", { level: 1, name: "HackIllinois" })
    ).toBeVisible();
    await expect(main.getByText("February 26–28, 2027")).toBeVisible();
    await expect(
        main.getByText("University of Illinois Urbana-Champaign", {
            exact: true
        })
    ).toBeVisible();
    await expect(
        main.getByRole("link", { name: "Register for HackIllinois 2027" })
    ).toHaveAttribute("href", "/register/general");
    await expect(
        main.getByRole("link", { name: "Learn more about HackOutlaws" })
    ).toHaveAttribute("href", "/challenge");
    await expect(
        main
            .getByRole("region", { name: "Last year we had…" })
            .getByRole("listitem")
    ).toHaveText(["800+ hackers", "80 unique schools", "226 projects"]);
    await expect(stories.locator("blockquote")).toHaveCount(3);
    await expect(stories.locator("figcaption")).toHaveText([
        "S.V. | Senior, CS + Statistics",
        "S.L. | Freshman, Computer Science",
        "P.S. | Junior, Electrical & Computer Engineering"
    ]);
    await expect(
        stories.getByText(/most valuable 36 hours of my undergrad/)
    ).toBeVisible();
    await expect(
        stories.getByText(/HackIllinois made it feel welcoming/)
    ).toBeVisible();
    await expect(
        stories.getByText(/combine software and hardware in a real project/)
    ).toBeVisible();
    await expect(
        main
            .getByRole("region", { name: "Howdy Hackers!" })
            .getByText(/making a lasting impact/)
    ).toBeVisible();
    await expect(
        main.getByRole("heading", {
            name: "Stay up-to-date with HackIllinois!"
        })
    ).toBeVisible();
    await expect(
        main.getByRole("textbox", {
            name: "Sign up for the newsletter to get updates!"
        })
    ).toBeVisible();
});

test("at 320px and 200% text size long copy reflows and FAQ expansion moves content down", async ({
    page
}) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#faq");
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await page.evaluate(() => document.fonts.ready);
    const faq = page.getByRole("region", { name: "FAQ", exact: true });
    const note = page.getByRole("region", { name: "Howdy Hackers!" });
    const question = faq.getByRole("button", {
        name: "Will there be reimbursement?"
    });
    const answer = faq.getByRole("link", { name: "travel reimbursement page" });
    await expect(question).toHaveAttribute("aria-expanded", "false");
    await question.focus();
    await page.keyboard.press("Tab");
    await expect(
        faq.getByRole("button", { name: "How can I help during the event?" })
    ).toBeFocused();
    const before = await note.evaluate(
        element => element.getBoundingClientRect().top + window.scrollY
    );

    await question.focus();
    await page.keyboard.press("Enter");
    await expect(question).toHaveAttribute("aria-expanded", "true");
    await expect(answer).toBeVisible();
    await expect(answer).toHaveCSS("font-size", "32px");
    await page.keyboard.press("Tab");
    await expect(answer).toBeFocused();
    const after = await note.evaluate(
        element => element.getBoundingClientRect().top + window.scrollY
    );
    expect(after).toBeGreaterThan(before + 50);

    const stories = page.getByRole("region", { name: "Hear from the Hackers" });
    for (const quote of await stories.locator("blockquote").all()) {
        await expect(quote.locator("p")).toHaveCSS("font-size", "32px");
        const box = (await quote.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(320);
        expect(box.width).toBeGreaterThan(180);
    }
    const register = (await page
        .getByRole("link", { name: "Register for HackIllinois 2027" })
        .boundingBox())!;
    const countdown = (await page.getByRole("timer").boundingBox())!;
    expect(register.y + register.height).toBeLessThan(countdown.y);
    const venue = (await page
        .getByText("University of Illinois Urbana-Champaign", { exact: true })
        .boundingBox())!;
    const saloon = (await page
        .getByText("Introducing… HackOutlaws", { exact: true })
        .boundingBox())!;
    expect(venue.y + venue.height).toBeLessThan(saloon.y);
    for (const control of [
        page.locator("#frontier-email"),
        page.getByRole("button", { name: "SUBSCRIBE", exact: true })
    ]) {
        expect((await control.boundingBox())!.width).toBeGreaterThan(230);
    }
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(320);
});
