import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

const UIUC = "University of Illinois at Urbana - Champaign";
const PDF = {
    name: "flight.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4")
};

type Options = {
    school?: string;
    requestTravelReimbursement?: boolean;
    rsvp?: Record<string, unknown>;
    directoryAllowed?: boolean;
    directoryStatus?: number;
    /** The RSVP is saved, but the response to the site is an error. */
    acceptAnswerLost?: boolean;
    storageStatus?: number;
};

/** A stand-in for Adonix. Returns the writes it received, in order. */
async function mockApi(page: Page, options: Options = {}) {
    const calls: { call: string; body: any }[] = [];
    const rsvp: Record<string, unknown> = {
        userId: "test-user",
        status: "ACCEPTED",
        admittedPro: false,
        response: "PENDING",
        emailSent: true,
        reimbursementValue: 0,
        correctProChallenge: false,
        ...options.rsvp
    };
    const bookings: any[] = [];

    await page.route(
        /^https?:\/\/[^/]+\/(auth|admission|profile|registration|directory|reimbursement|storage)(\/|$)/,
        async route => {
            const request = route.request();
            if (request.resourceType() === "document") return route.fallback();
            const path = new URL(request.url()).pathname;
            const call = `${request.method()} ${path}`;
            const send = (status: number, json: unknown) =>
                route.fulfill({
                    status,
                    headers: {
                        "Access-Control-Allow-Origin":
                            request.headers().origin || "*",
                        "Access-Control-Allow-Credentials": "true",
                        "Access-Control-Allow-Headers": "content-type",
                        "Access-Control-Allow-Methods":
                            "GET,POST,PUT,PATCH,DELETE"
                    },
                    json
                });
            if (request.method() === "OPTIONS") return send(200, {});
            if (request.method() !== "GET") {
                let body: any = null;
                try {
                    body = request.postDataJSON();
                } catch {
                    // The file upload is not JSON.
                }
                calls.push({ call, body });
            }

            switch (call) {
                case "GET /auth/token/":
                    return send(200, { jwt: "test" });
                case "GET /admission/rsvp/":
                    return send(200, rsvp);
                case "GET /registration":
                    return send(200, {
                        firstName: "Test",
                        lastName: "Hacker",
                        school: options.school ?? UIUC,
                        requestTravelReimbursement:
                            options.requestTravelReimbursement ?? false
                    });
                case "GET /directory/access/":
                    return send(200, {
                        allowed: options.directoryAllowed ?? true
                    });
                case "PATCH /directory/me/":
                    return send(options.directoryStatus ?? 200, {
                        error: "NotAdmitted",
                        message: "No access"
                    });
                case "PUT /admission/accept/":
                    rsvp.response = "ACCEPTED";
                    return options.acceptAnswerLost
                        ? send(500, { error: "InternalError", message: "Oops" })
                        : send(200, rsvp);
                case "PUT /admission/decline/":
                    rsvp.response = "DECLINED";
                    return send(200, rsvp);
                case "GET /reimbursement/receipts/":
                    return send(200, { submissions: bookings });
                case "POST /reimbursement/receipts/":
                    return send(201, {
                        id: "b1",
                        url: new URL("/storage/upload", request.url()).href,
                        fields: { key: "k" }
                    });
                case "POST /storage/upload":
                    return send(options.storageStatus ?? 200, {});
                case "POST /reimbursement/receipts/b1/complete/":
                    bookings.push({
                        id: "b1",
                        expenseDate: "2027-01-10",
                        requestedAmountCents: 12050,
                        originalFileName: "flight.pdf",
                        uploadCompletedAt: "2027-01-10T00:00:00.000Z",
                        status: "pending"
                    });
                    return send(200, bookings[0]);
                case "DELETE /reimbursement/receipts/b1/":
                    bookings.length = 0;
                    return send(200, { success: true });
                default:
                    return send(200, {});
            }
        }
    );
    return calls;
}

const button = (page: Page, name: string | RegExp) =>
    page.getByRole("button", { name });
const sent = (calls: { call: string; body: any }[], call: string) =>
    calls.filter(c => c.call === call);

async function openDetails(page: Page) {
    await page.goto("/rsvp");
    await button(page, "YES, I'M IN").click();
    await expect(
        page.getByRole("heading", { name: "YOUR DETAILS" })
    ).toBeVisible();
}

async function fillDetails(page: Page, joinDirectory = false) {
    await page.locator('input[name="discordTag"]').fill("testhacker");
    await page.locator('input[name="githubUsername"]').fill("octocat");
    await page.getByRole("radio", { name: "M", exact: true }).check();
    await page.getByRole("checkbox", { name: "None" }).check();
    const directory = page.locator("fieldset#joinDirectory");
    if (await directory.count()) {
        await directory
            .getByRole("radio", { name: joinDirectory ? "Yes" : "No" })
            .check();
    }
}

const nextStep = (page: Page) => button(page, /^(NEXT|TRAVEL)$/).last();
const submit = (page: Page) => button(page, "CONFIRM RSVP");

test("UIUC hacker: no travel step, no reimbursement, accepts at the end", async ({
    page
}) => {
    const calls = await mockApi(page, {
        requestTravelReimbursement: true,
        rsvp: { reimbursementValue: 100 }
    });
    await page.goto("/rsvp");
    await expect(page.getByText("General Attendee")).toBeVisible();
    await expect(page.getByText(/reimbursement/)).toHaveCount(0);
    await button(page, "YES, I'M IN").click();
    // Filled in from the application.
    await expect(page.locator('input[name="displayName"]')).toHaveValue("Test");
    await fillDetails(page);
    // "None" and a restriction exclude each other.
    const none = page.getByRole("checkbox", { name: "None" });
    const vegetarian = page.getByRole("checkbox", { name: "Vegetarian" });
    await vegetarian.check();
    await expect(none).not.toBeChecked();
    await none.check();
    await expect(vegetarian).not.toBeChecked();
    await vegetarian.check();
    const otherDietary = page.locator(
        'textarea[name="otherDietaryRestrictions"]'
    );
    await expect(otherDietary).toHaveCount(0);
    await page.getByRole("checkbox", { name: "Other" }).check();
    await otherDietary.fill("No mushrooms");
    await page.getByRole("radio", { name: "Avatar 3" }).check();
    expect(sent(calls, "PUT /admission/accept/")).toHaveLength(0);

    await submit(page).click();
    await expect(page.getByText("YOU'RE CONFIRMED!")).toBeVisible();
    const [accept] = sent(calls, "PUT /admission/accept/");
    expect(accept.body).toEqual({
        displayName: "Test",
        discordTag: "testhacker",
        avatarId: "character3",
        dietaryRestrictions: ["Vegetarian", "Other", "No mushrooms"],
        shirtSize: "M",
        githubUsername: "octocat"
    });
    expect(sent(calls, "PATCH /directory/me/")).toHaveLength(0);

    // A second visit goes straight to the share step.
    await page.reload();
    await expect(page.getByText("YOU'RE CONFIRMED!")).toBeVisible();
});

test("details are required before anything is sent", async ({ page }) => {
    const calls = await mockApi(page);
    await openDetails(page);
    await submit(page).click();
    await expect(page.getByText("Discord tag is required")).toBeVisible();
    await expect(page.getByText("Shirt size is required")).toBeVisible();
    await expect(
        page.getByText(/Select your dietary restrictions/)
    ).toBeVisible();
    await expect(page.getByText("GitHub username is required")).toBeVisible();
    await expect(page.getByText("Please select an option")).toBeVisible();
    await page
        .locator('input[name="githubUsername"]')
        .fill("https://github.com/octocat");
    await page.locator('input[name="githubUsername"]').blur();
    await expect(page.getByText(/Enter only your username/)).toBeVisible();
    expect(sent(calls, "PUT /admission/accept/")).toHaveLength(0);
});

test("driving hacker: can confirm without a booking", async ({ page }) => {
    const calls = await mockApi(page, {
        school: "Purdue University",
        rsvp: { reimbursementValue: 150, admittedPro: true }
    });
    await page.goto("/rsvp");
    await expect(page.getByText("HackOutlaw", { exact: true })).toBeVisible();
    await expect(page.getByText("$150")).toBeVisible();
    await button(page, "YES, I'M IN").click();
    await fillDetails(page);
    await nextStep(page).click();
    await expect(page.getByText("You're not confirmed yet.")).toBeVisible();

    await expect(page.getByText(/you won't be reimbursed/)).toBeVisible();
    await expect(page.getByText(/forfeit your reimbursement/)).toBeVisible();
    await expect(page.getByText(/driving \(we reimburse gas\)/)).toBeVisible();
    await submit(page).click();

    await expect(page.getByText("YOU'RE CONFIRMED!")).toBeVisible();
    expect(sent(calls, "PUT /admission/accept/")).toHaveLength(1);
    expect(sent(calls, "POST /reimbursement/receipts/")).toHaveLength(0);
});

test("booking hacker: a started booking is not lost, and the draft survives a reload", async ({
    page
}) => {
    const calls = await mockApi(page, {
        school: "Purdue University",
        requestTravelReimbursement: true,
        rsvp: { reimbursementValue: 100 }
    });
    await page.goto("/rsvp");
    await button(page, "YES, I'M IN").click();
    await fillDetails(page);
    await nextStep(page).click();
    await page.locator('input[name="bookingFile"]').setInputFiles(PDF);
    await submit(page).click();
    await expect(page.getByText(/didn't add it/)).toBeVisible();
    await button(page, "Clear").click();
    await expect(page.getByText(/didn't add it/)).toHaveCount(0);
    await page.locator('input[name="bookingFile"]').setInputFiles(PDF);
    await page.locator('input[name="bookingDate"]').fill("2027-01-10");
    await page.locator('input[name="bookingAmount"]').fill("120.50");
    await button(page, "Add booking").click();
    await expect(page.getByLabel("Uploaded bookings")).toContainText(
        "flight.pdf"
    );
    expect(sent(calls, "POST /reimbursement/receipts/")[0].body).toEqual({
        expenseDate: "2027-01-10",
        requestedAmountCents: 12050,
        contentType: "application/pdf",
        fileName: "flight.pdf"
    });

    await page.reload();
    await expect(page.getByLabel("Uploaded bookings")).toContainText("$120.50");
    await submit(page).click();
    await expect(page.getByText("YOU'RE CONFIRMED!")).toBeVisible();
    expect(sent(calls, "PUT /admission/accept/")).toHaveLength(1);
});

test("a failed booking upload is cleaned up and reported", async ({ page }) => {
    const calls = await mockApi(page, {
        school: "Purdue University",
        storageStatus: 403,
        rsvp: { reimbursementValue: 100 }
    });
    await openDetails(page);
    await fillDetails(page);
    await nextStep(page).click();
    await page.locator('input[name="bookingFile"]').setInputFiles(PDF);
    await page.locator('input[name="bookingDate"]').fill("2027-01-10");
    await page.locator('input[name="bookingAmount"]').fill("120.50");
    await button(page, "Add booking").click();
    await expect(page.getByText(/Upload failed/)).toBeVisible();
    expect(sent(calls, "DELETE /reimbursement/receipts/b1/")).toHaveLength(1);
});

test("other dietary restrictions are not sent after deselecting Other", async ({
    page
}) => {
    const calls = await mockApi(page);
    await openDetails(page);
    await fillDetails(page);
    const other = page.getByRole("checkbox", { name: "Other" });
    const text = page.locator('textarea[name="otherDietaryRestrictions"]');
    await other.check();
    await submit(page).click();
    await expect(page.getByText(/Tell us your other dietary/)).toBeVisible();
    expect(sent(calls, "PUT /admission/accept/")).toHaveLength(0);
    await text.fill("No mushrooms");
    await page.getByRole("checkbox", { name: "None" }).check();
    await expect(text).toHaveCount(0);
    await submit(page).click();
    await expect(page.getByText("YOU'RE CONFIRMED!")).toBeVisible();
    expect(
        sent(calls, "PUT /admission/accept/")[0].body.dietaryRestrictions
    ).toEqual(["None"]);
});

test("directory card is published after the RSVP, and can be retried", async ({
    page
}) => {
    const options: Options = { directoryStatus: 500 };
    const calls = await mockApi(page, options);
    await openDetails(page);
    await fillDetails(page, true);
    await submit(page).click();
    await expect(
        page.getByText("Add one skill for your directory card")
    ).toBeVisible();
    await page.locator('input[name="directorySkill"]').fill("Frontend");
    await page.getByRole("checkbox", { name: "Robotics" }).check();
    await page
        .locator("fieldset#lookingForTeam")
        .getByRole("radio", { name: "Yes" })
        .check();
    await submit(page).click();

    await expect(page.getByText("YOU'RE CONFIRMED!")).toBeVisible();
    await expect(page.getByText(/couldn't add you/)).toBeVisible();
    const order = calls.map(c => c.call);
    expect(order.indexOf("PUT /admission/accept/")).toBeLessThan(
        order.indexOf("PATCH /directory/me/")
    );
    expect(sent(calls, "PATCH /directory/me/")[0].body).toEqual({
        profile: {
            roles: ["hacker"],
            skills: ["Frontend"],
            interests: ["Robotics"],
            lookingForTeam: true
        },
        status: "published"
    });
    options.directoryStatus = 200;
    await button(page, "Try again").click();
    await expect(page.getByText(/couldn't add you/)).toHaveCount(0);
});

test("closed directory is not offered", async ({ page }) => {
    await mockApi(page, { directoryAllowed: false });
    await openDetails(page);
    await expect(page.getByText("Hacker directory")).toHaveCount(0);
    await fillDetails(page);
    await submit(page).click();
    await expect(page.getByText("YOU'RE CONFIRMED!")).toBeVisible();
});

test("an accept whose answer was lost still counts", async ({ page }) => {
    await mockApi(page, { acceptAnswerLost: true });
    await openDetails(page);
    await fillDetails(page);
    await submit(page).click();
    await expect(page.getByText("YOU'RE CONFIRMED!")).toBeVisible();
});

test("decline asks first, then says goodbye", async ({ page }) => {
    const calls = await mockApi(page);
    await page.goto("/rsvp");
    await button(page, "NO, DECLINE").click();
    await button(page, "Go back").click();
    expect(sent(calls, "PUT /admission/decline/")).toHaveLength(0);
    await button(page, "NO, DECLINE").click();
    await button(page, "Yes, decline").click();
    await expect(page.getByText("WE'RE SORRY TO SEE YOU GO!")).toBeVisible();
    expect(sent(calls, "PUT /admission/decline/")).toHaveLength(1);
});

test("no decision yet goes to the unavailable page", async ({ page }) => {
    await mockApi(page, { rsvp: { emailSent: false } });
    await page.goto("/rsvp");
    await expect(page).toHaveURL(/rsvp-unavailable/);
});

test("shows the deadline in event time", async ({ page }) => {
    await mockApi(page, { rsvp: { rsvpDeadline: "2099-01-26T05:59:59.000Z" } });
    await page.goto("/rsvp");
    await expect(
        page.getByText(/January 25, 2099.*11:59\sPM CST/)
    ).toBeVisible();
});

test("a hacker from another school without a reimbursement skips travel", async ({
    page
}) => {
    const calls = await mockApi(page, {
        school: "Purdue University",
        rsvp: { reimbursementValue: 0 }
    });
    await page.goto("/rsvp");
    await expect(button(page, "YES, I'M IN")).toBeVisible();
    await expect(page.getByText(/reimburse/i)).toHaveCount(0);
    await button(page, "YES, I'M IN").click();
    await fillDetails(page);
    await expect(button(page, /^travel$/i)).toHaveCount(0);
    await submit(page).click();
    await expect(page.getByText("YOU'RE CONFIRMED!")).toBeVisible();
    expect(sent(calls, "PUT /admission/accept/")).toHaveLength(1);
});

test("a hacker without a deadline is not told about one", async ({ page }) => {
    await mockApi(page, { rsvp: { rsvpDeadline: null } });
    await page.goto("/rsvp");
    await expect(
        page.getByText("Finish your RSVP as soon as you can.")
    ).toBeVisible();
    await expect(page.getByText(/deadline/i)).toHaveCount(0);
    await expect(button(page, "YES, I'M IN")).toBeVisible();
});

test("after the deadline a hacker can only decline", async ({ page }) => {
    await mockApi(page, { rsvp: { rsvpDeadline: "2020-01-01T00:00:00.000Z" } });
    await page.goto("/rsvp");
    await expect(page.getByText("The RSVP deadline has passed.")).toBeVisible();
    await expect(button(page, "YES, I'M IN")).toHaveCount(0);
    await button(page, "NO, DECLINE").click();
    await button(page, "Yes, decline").click();
    await expect(page.getByText("WE'RE SORRY TO SEE YOU GO!")).toBeVisible();
});

test("share: saves the train ticket as a video and an image", async ({
    page
}) => {
    test.setTimeout(90_000);
    await mockApi(page, { rsvp: { response: "ACCEPTED" } });
    await page.goto("/rsvp");
    await expect(
        page.getByRole("img", { name: /train ticket for TEST HACKER/ })
    ).toBeVisible();

    // It plays once, then offers to play again.
    await expect(button(page, "Replay")).toBeHidden();
    await expect(button(page, "Replay")).toBeVisible({ timeout: 20_000 });
    await button(page, "Replay").click();
    await expect(button(page, "Replay")).toBeHidden();

    const save = async (name: string) => {
        const [download] = await Promise.all([
            page.waitForEvent("download", { timeout: 60_000 }),
            button(page, name).click()
        ]);
        return {
            file: download.suggestedFilename(),
            data: await readFile(await download.path())
        };
    };
    const image = await save("Download image");
    expect(image.file).toBe("hackillinois-2027-ticket.png");
    expect(image.data.subarray(1, 4).toString()).toBe("PNG");

    const video = await save("Download video");
    expect(video.file).toBe("hackillinois-2027-ticket.mp4");
    expect(video.data.subarray(4, 8).toString()).toBe("ftyp");
    expect(video.data.includes("avc1")).toBe(true);
    await expect(page.getByText(/Video saved!/)).toBeVisible();
});
