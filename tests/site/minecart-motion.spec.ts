import { expect, type Locator, type Page, test } from "@playwright/test";

// The character minecart rolls in beside the Howdy Hackers letter. It never
// fades, and it comes to rest a little before the letter is fully on screen,
// so with scroll smoothing it looks stopped just as the whole letter shows.

const CART =
    '[aria-label="Three HackIllinois characters riding in a minecart"]';
// The cart travels x from -108cqw to -10cqw.
const FROM = -108;
const TO = -10;

const letter = (page: Page) =>
    page.locator('img[src*="/howdy-note"]').locator("..");

/** Scroll so the letter's resting bottom sits at `at` of the screen height
 * (1 = bottom edge) and let the scroll spring settle. */
async function scrollLetterBottomTo(page: Page, at: number) {
    await letter(page).evaluate((el, at) => {
        const lift = new DOMMatrix(getComputedStyle(el).transform).m42;
        const rest = el.getBoundingClientRect().bottom + scrollY - lift;
        scrollTo(0, rest - innerHeight * at);
    }, at);
    await page.waitForTimeout(900);
}

/** Share of the cart's travel still to go: 1 = not started, 0 = at rest. */
const travelLeft = (cart: Locator) =>
    cart.evaluate(
        (el, [from, to]) =>
            (new DOMMatrix(getComputedStyle(el).transform).m41 /
                (innerWidth / 100) -
                to) /
            (from - to),
        [FROM, TO]
    );

const opacity = (l: Locator) =>
    l.evaluate(el => Number(getComputedStyle(el).opacity));

for (const [label, viewport] of [
    ["desktop", { width: 1440, height: 900 }],
    ["laptop", { width: 1512, height: 860 }],
    ["wide desktop", { width: 1920, height: 1080 }],
    ["phone", { width: 390, height: 844 }]
] as const) {
    test.describe(`on a ${label}`, () => {
        test.use({ viewport });

        test("the cart rolls in without fading and stops before the letter is fully in view", async ({
            page
        }) => {
            await page.goto("/");
            const cart = page.locator(CART);
            const firstCart = page
                .locator('img[src*="/minecart-1"]')
                .locator("..");

            // Same start as before: just setting off when the letter's
            // bottom is almost two screens down.
            await scrollLetterBottomTo(page, 1.8);
            expect(await travelLeft(cart)).toBeGreaterThan(0.85);
            expect(await opacity(cart)).toBe(1);
            expect(await opacity(firstCart)).toBe(1);
            expect(await opacity(letter(page))).toBe(1);

            await scrollLetterBottomTo(page, 1.4);
            const mid = await travelLeft(cart);
            expect(mid).toBeGreaterThan(0.25);
            expect(mid).toBeLessThan(0.75);
            expect(await opacity(cart)).toBe(1);

            // At rest while the bottom of the letter is still just below
            // the screen.
            await scrollLetterBottomTo(page, 1.12);
            expect(Math.abs(await travelLeft(cart))).toBeLessThan(0.01);
            expect(await opacity(letter(page))).toBe(1);
        });
    });
}
