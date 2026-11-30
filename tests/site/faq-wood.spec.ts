import { expect, test } from "@playwright/test";

// The FAQ uses the wood, paper and nail art exported from the Figma FAQ
// frame as-is: no colour filters and no soft shadows.

test("the FAQ title is cream with a dark outline and hard drop", async ({
    page
}) => {
    await page.goto("/");
    const title = page.locator("#faq-title");
    const style = await title.evaluate(el => {
        const c = getComputedStyle(el);
        return {
            color: c.color,
            stroke: c.webkitTextStrokeWidth,
            shadow: c.textShadow
        };
    });
    expect(style.color).toBe("rgb(255, 239, 219)");
    // text-stroke draws lines inside Ultra's overlapping letters.
    expect(style.stroke).toBe("0px");
    expect(style.shadow).toContain("rgb(56, 29, 9)");
});

test("FAQ planks use the Figma wood with a hard shadow", async ({ page }) => {
    await page.goto("/");
    const button = page.getByRole("button", {
        name: "Who is eligible to attend?"
    });
    const plank = await button.evaluate(el => {
        const c = getComputedStyle(el, "::before");
        return { image: c.backgroundImage, filter: c.filter };
    });
    expect(plank.image).toContain("/landing/faq/plank.webp");
    // A hard shadow straight down: no blur, no colour filters.
    expect(plank.filter).toMatch(
        /^drop-shadow\(rgb\(38, 19, 5\) 0px [\d.]+px 0px\)$/
    );
});

test("an open answer sits on a wood board with paper and four nails", async ({
    page
}) => {
    await page.goto("/");
    const button = page.getByRole("button", {
        name: "Where is HackIllinois located?"
    });
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");

    const answer = page.locator("#answer-1");
    await expect(answer).toContainText("Urbana-Champaign");
    const look = await answer.evaluate(el => {
        const board = el.querySelector('[class*="_answerBoard__"]')!;
        const paper = el.querySelector('[class*="_answerPaper__"]')!;
        const b = getComputedStyle(board);
        const p = getComputedStyle(paper);
        return {
            board: b.backgroundImage,
            boardFilter: b.filter,
            paper: p.backgroundImage,
            color: p.color
        };
    });
    expect(look.board).toContain("/landing/faq/board.webp");
    expect(look.boardFilter).not.toContain("saturate");
    expect(look.paper).toContain("/landing/faq/paper.webp");
    expect(look.paper.match(/\/landing\/faq\/nail\.webp/g)).toHaveLength(4);
    expect(look.color).toBe("rgb(56, 31, 12)");
});
