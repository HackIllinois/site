import { expect, test, type Page } from "@playwright/test";

const TWO_MB = 2 * 1024 * 1024;

async function mockProfileSetupApi(
    page: Page,
    response = "ACCEPTED",
    dietaryRestrictions: string[] = []
) {
    await page.route(
        /^https?:\/\/[^/]+\/(auth|admission|profile|registration)(\/|$)/,
        async route => {
            const request = route.request();
            const path = new URL(request.url()).pathname;
            const headers = {
                "Access-Control-Allow-Origin": request.headers().origin || "*",
                "Access-Control-Allow-Credentials": "true",
                "Access-Control-Allow-Headers": "content-type",
                "Access-Control-Allow-Methods": "GET,POST,PUT"
            };

            if (request.method() === "OPTIONS") {
                await route.fulfill({ status: 204, headers });
                return;
            }

            if (path === "/auth/token") {
                await route.fulfill({
                    status: 200,
                    headers,
                    json: { jwt: "browser-test-token" }
                });
                return;
            }

            if (path === "/admission/rsvp/") {
                await route.fulfill({
                    status: 200,
                    headers,
                    json: {
                        userId: "test-user",
                        status: "ACCEPTED",
                        admittedPro: false,
                        response,
                        emailSent: true,
                        reimbursementValue: 0,
                        correctProChallenge: false
                    }
                });
                return;
            }

            if (path === "/profile" && request.method() === "GET") {
                await route.fulfill({
                    status: 200,
                    headers,
                    json: {
                        userId: "test-user",
                        displayName: "Test Hacker",
                        discordTag: "testhacker",
                        avatarUrl: "https://example.test/character1.png",
                        shirtSize: "M",
                        dietaryRestrictions,
                        points: 0,
                        pointsAccumulated: 0,
                        foodWave: 1
                    }
                });
                return;
            }

            await route.fulfill({ status: 200, headers, json: {} });
        }
    );
}

test.describe("Profile setup resume picker", () => {
    test("is keyboard-focusable, activates with Enter and Space, and exposes visible focus", async ({
        page
    }) => {
        await mockProfileSetupApi(page);
        await page.goto("/profile-setup");

        const resumeButton = page.getByRole("button", { name: /resume/i });
        await expect(resumeButton).toBeVisible();

        const discordInput = page.locator('input[name="discordTag"]');
        await discordInput.focus();
        await page.keyboard.press("Tab");

        await expect(resumeButton).toBeFocused();

        const focusOutline = await resumeButton.evaluate(el => {
            const style = getComputedStyle(el);
            return {
                outlineStyle: style.outlineStyle,
                outlineWidth: parseFloat(style.outlineWidth)
            };
        });
        expect(focusOutline.outlineStyle).not.toBe("none");
        expect(focusOutline.outlineWidth).toBeGreaterThan(0);

        const enterChooserPromise = page.waitForEvent("filechooser");
        await page.keyboard.press("Enter");
        const enterChooser = await enterChooserPromise;
        expect(enterChooser.element()).toBeTruthy();

        await resumeButton.focus();
        const spaceChooserPromise = page.waitForEvent("filechooser");
        await page.keyboard.press("Space");
        const spaceChooser = await spaceChooserPromise;
        expect(spaceChooser.element()).toBeTruthy();
    });

    test("enforces PDF-only up to 2 MB and associates errors with the picker", async ({
        page
    }) => {
        await mockProfileSetupApi(page);
        await page.goto("/profile-setup");

        const resumeButton = page.getByRole("button", { name: /resume/i });
        await expect(resumeButton).toBeVisible();
        await expect(resumeButton).toContainText("PDF, max 2 MB");
        await expect(resumeButton).not.toContainText("DOCX");
        await expect(resumeButton).not.toContainText("4MB");

        const fileInput = page.locator('input[type="file"]');
        await expect(fileInput).toHaveAttribute("accept", ".pdf");

        // Reject non-PDF (.docx)
        const docxChooserPromise = page.waitForEvent("filechooser");
        await resumeButton.focus();
        await page.keyboard.press("Enter");
        const docxChooser = await docxChooserPromise;
        await docxChooser.setFiles({
            name: "resume.docx",
            mimeType:
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            buffer: Buffer.from("fake docx")
        });

        const errorText = page.locator("#resume-upload-error");
        await expect(errorText).toHaveText("Please upload a PDF file.");
        await expect(resumeButton).toHaveAttribute(
            "aria-describedby",
            /resume-upload-error/
        );
        await expect(resumeButton).not.toContainText("Selected:");

        // Reject PDF over 2 MB
        const largeChooserPromise = page.waitForEvent("filechooser");
        await resumeButton.focus();
        await page.keyboard.press("Space");
        const largeChooser = await largeChooserPromise;
        await largeChooser.setFiles({
            name: "too-big.pdf",
            mimeType: "application/pdf",
            buffer: Buffer.alloc(TWO_MB + 1, 0x25)
        });

        await expect(errorText).toHaveText("File must be 2 MB or smaller.");
        await expect(resumeButton).not.toContainText("Selected:");

        // Accept valid PDF <= 2 MB
        const validChooserPromise = page.waitForEvent("filechooser");
        await resumeButton.focus();
        await page.keyboard.press("Enter");
        const validChooser = await validChooserPromise;
        await validChooser.setFiles({
            name: "valid-resume.pdf",
            mimeType: "application/pdf",
            buffer: Buffer.from("%PDF-1.4\n%valid")
        });

        await expect(errorText).toHaveCount(0);
        await expect(resumeButton).toContainText("Selected: valid-resume.pdf");
    });

    test("sends a hacker who has not accepted yet to the RSVP", async ({
        page
    }) => {
        await mockProfileSetupApi(page, "PENDING");
        await page.goto("/profile-setup");
        await expect(page).toHaveURL(/\/rsvp$/);
    });

    test("editing keeps every custom dietary restriction", async ({ page }) => {
        await mockProfileSetupApi(page, "ACCEPTED", [
            "Vegan",
            "No mushrooms",
            "No garlic"
        ]);
        await page.goto("/profile-setup");
        await expect(
            page.locator('textarea[name="otherDietaryRestrictions"]')
        ).toHaveValue("No mushrooms, No garlic");
        const saved = page.waitForRequest(
            request =>
                request.method() === "PUT" && request.url().includes("/profile")
        );
        await page.getByRole("button", { name: "Update", exact: true }).click();
        expect((await saved).postDataJSON().dietaryRestrictions).toEqual([
            "Vegan",
            "Other",
            "No mushrooms, No garlic"
        ]);
    });
});
