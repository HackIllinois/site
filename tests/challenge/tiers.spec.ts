import { expect, test } from "@playwright/test";

test("keeps a passing report visible, unlocks the next download and resumes on refresh", async ({
    page,
    baseURL
}) => {
    await page
        .context()
        .addCookies([{ name: "jwt", value: "test-session", url: baseURL! }]);
    let passed = 0;
    function status() {
        const tiers = [1, 2, 3].map(tier => {
            const done = tier <= passed;
            const instanceId = `tier${tier}-sample`;
            const passPoints = [1004, 4860, 8069][tier - 1];
            return {
                tier,
                passPoints,
                instanceId,
                passed: done,
                unlocked: tier <= passed + 1,
                bestScore: done ? passPoints : 0,
                normalizedScore: done ? 1 : 0,
                attempts: done ? 1 : 0,
                lastReport: done
                    ? {
                          instance: instanceId,
                          score: passPoints,
                          completed: 3,
                          totalOrders: 3,
                          onTime: 3,
                          lateMinutes: 0,
                          travelMinutes: 20,
                          errors: []
                      }
                    : null
            };
        });
        return {
            ...tiers[0],
            tiers,
            complete: passed === 3,
            passRatio: 0.9,
            overallScore: passed / 3
        };
    }
    await page.route(
        /\/auth\/token$|\/registration(?:$|\/status\/$|\/challenge\/)/,
        async route => {
            const path = new URL(route.request().url()).pathname;
            const headers = {
                "Access-Control-Allow-Origin": new URL(baseURL!).origin,
                "Access-Control-Allow-Credentials": "true"
            };
            if (path === "/auth/token")
                return route.fulfill({
                    headers,
                    json: { jwt: "test-session" }
                });
            if (path === "/registration")
                return route.fulfill({ headers, json: { pro: true } });
            if (path === "/registration/status/")
                return route.fulfill({ headers, json: { alive: true } });
            if (path.startsWith("/registration/challenge/world/"))
                return route.fulfill({
                    headers,
                    json: { instance: `tier${passed + 1}-sample` }
                });
            if (route.request().method() === "POST") {
                expect(path).toBe(`/registration/challenge/${passed + 1}/`);
                passed++;
            } else expect(path).toBe("/registration/challenge/");
            return route.fulfill({ headers, json: status() });
        }
    );
    await page.goto("/challenge/description");
    await expect(
        page.getByText(/Pass all three tiers to become eligible/)
    ).toBeVisible();
    await expect(
        page.getByRole("button", { name: "Tier 2 Locked" })
    ).toBeDisabled();
    await expect(page.getByLabel("Selected tier status")).toContainText(
        "Reach 1,004 points"
    );
    await expect(page.getByText("Tier 1: Solo Mission")).toBeVisible();
    await expect(page.getByText("Tier 2: Full Crew")).toHaveCount(0);
    await expect(page.getByText("Tier 3 starts with 0 coins")).toHaveCount(0);
    await expect(page.getByText(/eligible for HackOutlaws/)).toBeVisible();
    for (const tier of [1, 2, 3]) {
        const downloaded = page.waitForEvent("download");
        await page
            .getByRole("button", {
                name: `Download world-tier-${tier}.json`
            })
            .click();
        expect((await downloaded).suggestedFilename()).toBe(
            `world-tier-${tier}.json`
        );
        await page.locator('input[type="file"]').setInputFiles({
            name: "plan.json",
            mimeType: "application/json",
            buffer: Buffer.from(
                JSON.stringify({ instance: `tier${tier}-sample`, routes: {} })
            )
        });
        await page
            .getByRole("button", { name: "Submit plan", exact: true })
            .click();
        await expect(
            page.getByText(`points on tier${tier}-sample`)
        ).toBeVisible();
        await expect(page.getByText("3 / 3", { exact: true })).toBeVisible();
        if (tier < 3) {
            await expect(page.getByText("Welcome to the gang")).toHaveCount(0);
            await page
                .getByRole("link", { name: `Continue to Tier ${tier + 1}` })
                .click();
            await expect(
                page.getByRole("button", { name: "Submit plan", exact: true })
            ).toBeDisabled();
            await expect(page.getByLabel("Selected tier status")).toContainText(
                `Reach ${tier === 1 ? "4,860" : "8,069"} points`
            );
            await expect(
                page.getByText(
                    tier === 1 ? "Tier 2: Full Crew" : "Tier 3: Saloon Heist"
                )
            ).toBeVisible();
            await expect(
                page.getByText(`Lay down your Tier ${tier + 1} plan`)
            ).toBeVisible();
        }
        if (tier === 1) {
            await page.reload();
            await expect(
                page.getByRole("button", { name: "Tier 2 Available" })
            ).toHaveAttribute("aria-pressed", "true");
        }
    }
    await expect(
        page.getByRole("button", { name: "Tier 3 Passed" })
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
        page.getByText(/You completed the Pro Challenge\./)
    ).toBeVisible();
    await expect(
        page.getByText(/Keep an eye on your inbox for an application status/)
    ).toBeVisible();
    await page.getByRole("button", { name: "Tier 1 Passed" }).click();
    await expect(page.getByText("points on tier1-sample")).toBeVisible();
});

for (const scenario of [
    {
        ratio: 0.6,
        target: 1000,
        rule: "an average of 60%",
        note: "Reach 1,000 points"
    },
    {
        ratio: 0.75,
        target: 837,
        rule: "Pass all three tiers to become eligible",
        note: "Reach 837 points"
    },
    {
        ratio: 0.9,
        target: null,
        rule: "Pass all three tiers to become eligible",
        note: "isn’t posted yet"
    }
]) {
    test(`explains qualification with pass ratio ${scenario.ratio} and target ${scenario.target}`, async ({
        page,
        baseURL
    }) => {
        await page
            .context()
            .addCookies([
                { name: "jwt", value: "test-session", url: baseURL! }
            ]);
        const tier = {
            tier: 1,
            instanceId: "tier1-sample",
            unlocked: true,
            passed: false,
            bestScore: 120,
            attempts: 1,
            passPoints: scenario.target,
            normalizedScore: scenario.target === null ? null : 0.1,
            lastReport: null
        };
        await page.route(
            /\/auth\/token$|\/registration(?:$|\/status\/$|\/challenge\/)/,
            async route => {
                const path = new URL(route.request().url()).pathname;
                const json =
                    path === "/auth/token"
                        ? { jwt: "test-session" }
                        : path === "/registration"
                          ? { pro: true }
                          : path === "/registration/status/"
                            ? { alive: true }
                            : {
                                  ...tier,
                                  tiers: [tier],
                                  passRatio: scenario.ratio,
                                  overallScore: null,
                                  complete: false
                              };
                return route.fulfill({
                    headers: {
                        "Access-Control-Allow-Origin": new URL(baseURL!).origin,
                        "Access-Control-Allow-Credentials": "true"
                    },
                    json
                });
            }
        );
        await page.goto("/challenge/description");
        await expect(
            page.getByText(scenario.rule, { exact: false })
        ).toBeVisible();
        await expect(page.getByLabel("Selected tier status")).toContainText(
            scenario.note
        );
        if (scenario.target === null)
            await expect(page.getByRole("meter")).toHaveCount(0);
    });
}
