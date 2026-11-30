import { expect, test } from "@playwright/test";

// The FAQ uses the wood, paper and nail art exported from the Figma FAQ
// frame as-is: no colour filters and no soft shadows.

test("the FAQ title uses the shared visually-hidden heading pattern", async ({
    page
}) => {
    await page.goto("/");
    const title = page.locator("#faq-title");
    const style = await title.evaluate(el => {
        const c = getComputedStyle(el);
        return {
            position: c.position,
            width: c.width,
            height: c.height,
            clipPath: c.clipPath
        };
    });
    expect(style).toEqual({
        position: "absolute",
        width: "1px",
        height: "1px",
        clipPath: "inset(50%)"
    });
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

test("every open answer has the same paper corners and nail spots", async ({
    page
}) => {
    await page.goto("/");
    const looks = [];
    // A short answer (1) and the longest (7): the paper corners and nails must
    // not stretch with the answer's height.
    for (const index of [1, 7]) {
        const button = page.locator(`[aria-controls="answer-${index}"]`);
        await button.scrollIntoViewIfNeeded();
        await button.click();
        await expect(button).toHaveAttribute("aria-expanded", "true");
        const answer = page.locator(`#answer-${index}`);
        // Let the 260ms open animation finish before measuring.
        await page.waitForTimeout(500);
        looks.push(
            await answer.evaluate(el => {
                const board = el.querySelector('[class*="_answerBoard__"]')!;
                const paper = el.querySelector('[class*="_answerPaper__"]')!;
                const b = getComputedStyle(board);
                const p = getComputedStyle(paper);
                const nails = getComputedStyle(paper, "::after");
                return {
                    board: b.borderImageSource,
                    boardSlice: b.borderImageSlice,
                    boardFilter: b.filter,
                    paper: p.borderImageSource,
                    paperSlice: p.borderImageSlice,
                    paperCorner: p.borderImageWidth,
                    nails: nails.backgroundImage.match(/nail\.webp/g)?.length,
                    nailSpots: nails.backgroundPosition,
                    height: paper.getBoundingClientRect().height,
                    color: p.color
                };
            })
        );
        await button.click();
    }
    const [short, long] = looks;
    expect(long.height).toBeGreaterThan(short.height * 1.3);
    for (const look of looks) {
        expect(look.board).toContain("/landing/faq/board.webp");
        expect(look.paper).toContain("/landing/faq/paper.webp");
        // Corners are fixed-size slices, not part of a full-box stretch.
        expect(look.paperSlice).toContain("fill");
        expect(look.boardSlice).toContain("fill");
        expect(look.boardFilter).not.toContain("saturate");
        expect(look.nails).toBe(4);
        expect(look.color).toBe("rgb(56, 31, 12)");
    }
    expect(long.paperCorner).toBe(short.paperCorner);
    expect(long.nailSpots).toBe(short.nailSpots);
});
