import { expect, test, type Locator } from "@playwright/test";

function readPose(wheel: Locator) {
    return wheel.evaluate(button => {
        const rotor = button.querySelector("div")!;
        const ball = button.querySelector("span")!;
        const center = button.getBoundingClientRect();
        const ballRect = ball.getBoundingClientRect();
        const dx =
            ballRect.x + ballRect.width / 2 - center.x - center.width / 2;
        const dy =
            ballRect.y + ballRect.height / 2 - center.y - center.height / 2;
        const rotorMatrix = new DOMMatrix(getComputedStyle(rotor).transform);
        return {
            radius: (Math.hypot(dx, dy) / center.width) * 412,
            ball: (Math.atan2(dy, dx) * 180) / Math.PI,
            rotor: (Math.atan2(rotorMatrix.b, rotorMatrix.a) * 180) / Math.PI
        };
    });
}

const angleDelta = (from: number, to: number) =>
    ((to - from + 540) % 360) - 180;
const pocketOffset = ({ ball, rotor }: Awaited<ReturnType<typeof readPose>>) =>
    ((ball - rotor + 360) % 10) - 5;

test("the roulette ball counter-rotates on the track and settles into a moving pocket", async ({
    page
}) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const start = new Date("2026-11-29T12:00:00Z");
    await page.clock.install({ time: start });
    await page.clock.pauseAt(new Date(+start + 1000));
    await page.goto("/challenge");
    const wheel = page.getByRole("button", { name: "Spin the roulette wheel" });
    await expect(wheel.locator("span")).toHaveAttribute("style", /translateX/);
    const ready = await readPose(wheel);
    expect(ready.radius).toBeCloseTo(244, 0);

    await wheel.scrollIntoViewIfNeeded();
    await expect
        .poll(async () => {
            await page.clock.runFor(32);
            return angleDelta(ready.rotor, (await readPose(wheel)).rotor);
        })
        .toBeGreaterThan(10);
    const launched = await readPose(wheel);
    expect(launched.radius).toBeCloseTo(244, 0);
    expect(angleDelta(ready.ball, launched.ball)).toBeLessThan(-10);

    await page.clock.runFor(2000);
    const onTrack = await readPose(wheel);
    expect(onTrack.radius).toBeCloseTo(244, 0);

    await page.clock.runFor(1400);
    const dropping = await readPose(wheel);
    expect(dropping.radius).toBeGreaterThan(137);
    expect(dropping.radius).toBeLessThan(244);

    await page.clock.runFor(850);
    const seated = await readPose(wheel);
    expect(seated.radius).toBeCloseTo(137, 0);
    expect(pocketOffset(seated)).toBeCloseTo(0, 0);

    await page.clock.runFor(1000);
    const stopped = await readPose(wheel);
    const finalTurn = angleDelta(seated.rotor, stopped.rotor);
    expect(finalTurn).toBeGreaterThan(1);
    expect(angleDelta(seated.ball, stopped.ball)).toBeCloseTo(finalTurn, 1);

    await wheel.press("Enter");
    await page.clock.runFor(70);
    const replay = await readPose(wheel);
    expect(replay.radius).toBeCloseTo(244, 0);
    expect(angleDelta(stopped.rotor, replay.rotor)).toBeGreaterThan(10);
});

test("phone copy clears the board and scrolling starts the wheel", async ({
    page
}) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/challenge");
    const table = page.locator("#about-outlaws");
    const wheel = table.getByRole("button", {
        name: "Spin the roulette wheel"
    });
    await expect(wheel.locator("span")).toHaveAttribute("style", /translateX/);
    const ready = await readPose(wheel);
    await table.scrollIntoViewIfNeeded();
    await expect
        .poll(async () => (await readPose(wheel)).rotor)
        .not.toBe(ready.rotor);

    await page.evaluate(() => document.fonts.ready);
    const copy = table.locator("p");
    const board = table.locator("svg").filter({ hasText: "EVEN" });
    await expect(board).toBeVisible();
    expect(
        await copy.evaluate(p => parseFloat(getComputedStyle(p).fontSize))
    ).toBeGreaterThanOrEqual(12);
    expect(
        await copy.evaluate(p => p.getBoundingClientRect().bottom)
    ).toBeLessThan(
        await board.evaluate(svg => svg.getBoundingClientRect().top)
    );
});

test("reduced motion seats the ball immediately", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/challenge");
    const wheel = page.getByRole("button", { name: "Spin the roulette wheel" });
    await expect(wheel.locator("span")).toHaveAttribute("style", /translateX/);
    const ready = await readPose(wheel);
    expect(ready.radius).toBeCloseTo(137, 0);
    await wheel.click();
    const result = await readPose(wheel);
    expect(result.radius).toBeCloseTo(137, 0);
    expect(pocketOffset(result)).toBeCloseTo(0, 0);
    expect(result.rotor).toBe(ready.rotor);
});
