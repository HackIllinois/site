import { expect, test } from "@playwright/test";

const NOTE =
    "A response to this question is required to be eligible for the beginner-level prize.";

test("the first-hackathon question says it is needed for the beginner prize", async ({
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
                    phoneNumber: "2175550100",
                    // "0" = this is my first hackathon
                    hackathonsParticipated: "0"
                };
            } else if (path === "/registration") {
                status = 404;
                data = { error: "NotFound" };
            }
            await route.fulfill({ status, headers, json: data });
        }
    );
    const baseURL = testInfo.project.use.baseURL || "http://127.0.0.1:3018";
    await page
        .context()
        .addCookies([
            { name: "jwt", value: "browser-test-token", url: baseURL }
        ]);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#background-information$/);

    const label = page.locator("label").filter({
        hasText:
            "Why would you like to participate in HackIllinois as your first hackathon?"
    });
    await expect(label).toHaveCount(1);
    await expect(label).toContainText("~150 words");
    const response = page.locator("textarea[name=firstHackathonReason]");
    const note = page.getByText(NOTE, { exact: true });
    await expect(note).toBeVisible();
    const responseBox = await response.boundingBox();
    const noteBox = await note.boundingBox();
    expect(responseBox).not.toBeNull();
    expect(noteBox).not.toBeNull();
    expect(noteBox!.y).toBeGreaterThan(responseBox!.y + responseBox!.height);
});
