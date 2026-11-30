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

test("the live FAQ title covers the FAQ painted in the background", async ({
    page
}) => {
    await page.goto("/#faq");
    const title = page.locator("#faq-title");
    await title.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    const box = (await title.boundingBox())!;
    const clip = {
        x: box.x - 20,
        y: box.y - 20,
        width: box.height * 4,
        height: box.height + 40
    };

    // The painted title alone, then the live title alone.
    await title.evaluate(el => (el.style.visibility = "hidden"));
    const painted = await page.screenshot({ clip });
    await title.evaluate(el => {
        el.style.visibility = "";
        el.style.textShadow = "none";
    });
    await page.addStyleTag({
        content:
            "img { visibility: hidden !important } * { background: transparent !important } html, body { background: #000 !important }"
    });
    const live = await page.screenshot({ clip });

    // Bounding box of the cream letter fill in each capture.
    const inkBox = (png: Buffer) =>
        page.evaluate(
            async src => {
                const img = new Image();
                img.src = src;
                await img.decode();
                const canvas = document.createElement("canvas");
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext("2d")!;
                ctx.drawImage(img, 0, 0);
                const { data } = ctx.getImageData(0, 0, img.width, img.height);
                let [left, top, right, bottom] = [Infinity, Infinity, -1, -1];
                for (let y = 0; y < img.height; y++) {
                    for (let x = 0; x < img.width; x++) {
                        const i = (y * img.width + x) * 4;
                        if (
                            data[i] > 230 &&
                            data[i + 1] > 215 &&
                            data[i + 2] > 190
                        ) {
                            left = Math.min(left, x);
                            right = Math.max(right, x);
                            top = Math.min(top, y);
                            bottom = Math.max(bottom, y);
                        }
                    }
                }
                return { left, top, right, bottom };
            },
            `data:image/png;base64,${png.toString("base64")}`
        );

    const a = await inkBox(painted);
    const b = await inkBox(live);
    expect(a.right).toBeGreaterThan(0);
    for (const side of ["left", "top", "right", "bottom"] as const) {
        expect(Math.abs(a[side] - b[side])).toBeLessThanOrEqual(1);
    }
});
