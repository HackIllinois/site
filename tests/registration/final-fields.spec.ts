import { expect, test, type Page, type TestInfo } from "@playwright/test";

const words = (n: number) => Array(n).fill("word").join(" ");

const signInEmail = "sign-in@example.com";

const personal = {
    firstName: "Test",
    lastName: "Applicant",
    age: "18",
    email: "test@example.com",
    phoneNumber: "2175550100"
};

// Complete through Background Information. Resume and acknowledgements are
// session-scoped, so every draft reload resumes on Application Questions.
const draft = {
    ...personal,
    gender: "Woman",
    race: ["Hispanic or Latinx", "White"],
    country: "United States",
    state: "Illinois",
    school: "University of Illinois at Urbana - Champaign",
    education: "Undergraduate University (3+ year)",
    graduate: "Spring 2028",
    major: "Computer science, computer engineering, or software engineering",
    underrepresented: "No",
    hackathonsParticipated: "1",
    interestSoftware: "1",
    interestHardware: "2",
    application1: words(20),
    application2: words(20),
    attribution: ["Discord"],
    eventInterest: ["Winning Prizes"],
    requestTravelReimbursement: false
};

async function mockApi(
    page: Page,
    saved: object,
    testInfo: TestInfo,
    newsletterStatus = 200,
    submitOutcome:
        | "success"
        | "saved-response-lost"
        | "rejected"
        | "already-submitted"
        | "different-account" = "success",
    accountEmail = signInEmail,
    savedEmail = signInEmail
) {
    const submitted: Record<string, unknown>[] = [];
    const newsletterSubs: Record<string, unknown>[] = [];
    let savedSubmission: Record<string, unknown> | undefined;
    const submissionReads: string[] = [];
    const draftSaves: Record<string, unknown>[] = [];
    // Draft saves Adonix received after the application was submitted.
    const lateDraftSaves: Record<string, unknown>[] = [];
    await page.route("https://s3.amazonaws.com/mock-resume-upload/**", route =>
        route.fulfill({
            status: 204,
            headers: { "Access-Control-Allow-Origin": "*" }
        })
    );
    await page.route(
        /^https?:\/\/[^/]+\/(?:(auth|resume|newsletter)(\/|$)|user\/?$|registration(\/(status\/?|draft|submit))?$)/,
        async route => {
            const request = route.request();
            const path = new URL(request.url()).pathname;
            const headers = {
                "Access-Control-Allow-Origin": request.headers().origin || "*",
                "Access-Control-Allow-Credentials": "true"
            };
            if (request.method() === "OPTIONS") {
                await route.fulfill({ status: 204, headers });
                return;
            }
            let status = 200;
            let data: object = {};
            if (path === "/auth/token") {
                const payload = Buffer.from(
                    JSON.stringify({ id: "test-user" })
                ).toString("base64url");
                data = { jwt: `test.${payload}.test` };
            } else if (path === "/user")
                data = { userId: "test-user", email: accountEmail };
            else if (path === "/registration/status/") data = { alive: true };
            else if (path === "/resume/upload") {
                data = {
                    url: "https://s3.amazonaws.com/mock-resume-upload/",
                    fields: {}
                };
            } else if (path === "/registration/draft") {
                data = request.method() === "GET" ? saved : {};
                const body =
                    request.method() === "PUT" ? request.postDataJSON() : {};
                if (request.method() === "PUT") draftSaves.push(body);
                // Like Adonix, area interest ranks must be "0", "1" or "2".
                const badRank = ["interestSoftware", "interestHardware"].some(
                    key => key in body && !/^[012]$/.test(body[key])
                );
                if (badRank) {
                    status = 400;
                    data = { error: "BadRequest" };
                }
                // Like Adonix, refuse draft saves once the application exists.
                else if (request.method() === "PUT" && submitted.length > 0) {
                    lateDraftSaves.push(request.postDataJSON());
                    status = 400;
                    data = {
                        error: "AlreadySubmitted",
                        message: "You've already submitted your registration!"
                    };
                }
            } else if (path === "/registration/submit") {
                const body = request.postDataJSON();
                submitted.push(body);
                if (submitOutcome !== "rejected") {
                    savedSubmission = {
                        ...body,
                        userId:
                            submitOutcome === "different-account"
                                ? "other-user"
                                : "test-user",
                        email: savedEmail
                    };
                }
                if (submitOutcome === "success") {
                    data = savedSubmission!;
                } else if (submitOutcome === "already-submitted") {
                    status = 400;
                    data = { error: "AlreadySubmitted" };
                } else {
                    status = 500;
                    data = {
                        error: "SubmitFailed",
                        message: "Could not submit your application"
                    };
                }
            } else if (path === "/newsletter/subscribe/") {
                newsletterSubs.push(request.postDataJSON());
                status = newsletterStatus;
            } else if (path === "/registration") {
                submissionReads.push(path);
                if (savedSubmission) data = savedSubmission;
                else {
                    status = 404;
                    data = { error: "NotFound" };
                }
            }
            await route.fulfill({ status, headers, json: data });
        }
    );
    await page.context().addCookies([
        {
            name: "jwt",
            value: "browser-test-token",
            url: testInfo.project.use.baseURL || "http://127.0.0.1:3018"
        }
    ]);
    return {
        submitted,
        newsletterSubs,
        lateDraftSaves,
        draftSaves,
        submissionReads
    };
}

const next = (page: Page, testInfo: TestInfo, desktopLabel: string) =>
    page
        .getByRole("button", {
            name: testInfo.project.use.isMobile ? "NEXT" : desktopLabel,
            exact: true
        })
        .click();

const timingKey = "hackillinois:questions:2027:test-user";
const localAnalytics =
    process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN === "phc_registration_test";

// Start the dev server and this suite with the same local test token.
// The PostHog SDK drops automated visits, so check the browser's totals here.
test("question timing counts visible visits across reloads, until submission", async ({
    page
}, testInfo) => {
    test.skip(!localAnalytics, "Requires the local analytics fixture.");
    const start = Date.UTC(2026, 11, 15);
    const at = (seconds: number) =>
        page.clock.setFixedTime(start + seconds * 1000);
    const timing = () =>
        page.evaluate(
            key => JSON.parse(localStorage.getItem(key) || "null"),
            timingKey
        );
    const hide = (hidden: boolean) =>
        page.evaluate(value => {
            Object.defineProperty(document, "hidden", {
                configurable: true,
                value
            });
            document.dispatchEvent(new Event("visibilitychange"));
        }, hidden);
    const otherKeys = [
        "hackillinois:questions:2026:test-user",
        "hackillinois:questions:2027:other-user"
    ];
    await page.addInitScript(keys => {
        for (const key of keys) {
            localStorage.setItem(
                key,
                JSON.stringify({ openedAt: 1, lastEnd: 1001, visibleMs: 1000 })
            );
        }
    }, otherKeys);
    await mockApi(page, { ...draft, application3: words(50) }, testInfo);
    await at(0);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#application-questions$/);
    await at(10);
    await hide(true);
    expect(await timing()).toMatchObject({
        openedAt: start,
        visibleMs: 10_000
    });
    await at(70);
    await hide(false);
    await at(80);
    await page.reload();
    await expect(page).toHaveURL(/#application-questions$/);
    await uploadResume(page);
    await at(90);
    await next(page, testInfo, "ATTENDING");
    await page.getByText("I understand", { exact: true }).click();
    expect(await timing()).toMatchObject({
        openedAt: start,
        visibleMs: 30_000
    });

    await at(86_400);
    await next(page, testInfo, "REVIEW");
    await expect(page).toHaveURL(/#review-and-submit$/);
    for (const field of [
        "reviewedAcknowledge",
        "codeOfConductAcknowledge",
        "mlhDataSharingAcknowledge",
        "legalAcknowledge"
    ]) {
        await page.locator(`#${field} input[type=checkbox]`).check();
    }
    expect(await timing()).toMatchObject({
        openedAt: start,
        visibleMs: 30_000
    });
    await page
        .getByRole("button", { name: /submit/i })
        .last()
        .click();
    await expect(page).toHaveURL(/#confirmation$/);
    expect(await timing()).toBeNull();
    expect(
        await page.evaluate(
            keys =>
                keys.map(
                    key => JSON.parse(localStorage.getItem(key)!).visibleMs
                ),
            otherKeys
        )
    ).toEqual([1000, 1000]);
});

test("applicants without a country in their draft must select a country", async ({
    page
}, testInfo) => {
    await mockApi(page, { ...draft, country: "" }, testInfo);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#background-information$/);

    const country = page.locator("#country").getByRole("combobox");
    await expect(country).toHaveValue("");
    await next(page, testInfo, "APPLICATION");
    await expect(
        page.getByText("Country is required", { exact: true })
    ).toBeVisible();

    await country.fill("Yugoslavia");
    await expect(page.getByText("No options")).toBeVisible();
    await country.fill("Montenegro");
    await page.getByRole("option", { name: "Montenegro", exact: true }).click();
    await expect(country).toHaveValue("Montenegro");
    await next(page, testInfo, "APPLICATION");
    await expect(page).toHaveURL(/#application-questions$/);
});

const uploadResume = async (page: Page) => {
    await page.locator("input[type=file][name=hasResume]").setInputFiles({
        name: "resume.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.4\n%%EOF")
    });
    await expect(page.getByText("resume.pdf")).toBeVisible();
    await expect(page.getByText("Uploading...")).toHaveCount(0);
    await expect(page.getByText("Upload failed")).toHaveCount(0);
};

test("progress fits the viewport and each Back plaque points left", async ({
    page
}, testInfo) => {
    await mockApi(page, { ...draft, application3: words(50) }, testInfo);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#application-questions$/);

    const mobile = testInfo.project.use.isMobile;
    const progress = page.getByRole("navigation", {
        name: "Registration progress"
    });
    const checkStep = async (number: number, name: string) => {
        await expect(progress.locator('[aria-current="step"]')).toHaveText(
            name
        );
        await expect(progress.getByText(`Step ${number} of 6 · ${name}`))[
            mobile ? "toBeVisible" : "toBeHidden"
        ]();
        const markers = progress.locator("svg");
        await expect(markers).toHaveCount(6);
        expect(
            await markers.evaluateAll(nodes =>
                nodes.every(node => {
                    const { left, right, width } = node.getBoundingClientRect();
                    return left >= 0 && right <= window.innerWidth && width > 0;
                })
            )
        ).toBe(true);
    };
    const checkPlaque = async (name: string, transform: string) => {
        const button = page.getByRole("button", { name, exact: true });
        const artwork = button.locator("[aria-hidden=true]");
        await expect(artwork).toHaveCSS("transform", transform);
        await artwork.evaluate(async el => {
            const image = new Image();
            image.src = getComputedStyle(el).backgroundImage.slice(5, -2);
            await image.decode();
        });
        return button;
    };
    const back = "matrix(-1, 0, 0, 1, 0, 0)";

    await checkStep(3, "Application Questions");
    await (await checkPlaque(mobile ? "BACK" : "BACKGROUND", back)).click();
    await expect(page).toHaveURL(/#background-information$/);
    await checkStep(2, "Background Information");
    await (await checkPlaque(mobile ? "BACK" : "PERSONAL", back)).click();
    await expect(page).toHaveURL(/#personal-information$/);
    await checkStep(1, "Personal Details");

    await (await checkPlaque(mobile ? "NEXT" : "BACKGROUND", "none")).click();
    await expect(page).toHaveURL(/#background-information$/);
    await progress
        .getByRole("button", { name: "Application Questions" })
        .press("Enter");
    await expect(page).toHaveURL(/#application-questions$/);
    await expect(
        progress.getByRole("button", { name: "Review & Submit" })
    ).toHaveCount(0);

    await uploadResume(page);
    await next(page, testInfo, "ATTENDING");
    await expect(page).toHaveURL(/#attending-hackillinois$/);
    await checkStep(4, "Attending HackIllinois");
    await checkPlaque(mobile ? "BACK" : "APPLICATION", back);
    await page.getByText("I understand", { exact: true }).click();
    await next(page, testInfo, "REVIEW");
    await expect(page).toHaveURL(/#review-and-submit$/);
    await checkStep(5, "Review & Submit");
    await checkPlaque(mobile ? "BACK" : "ATTENDING", back);
    await checkPlaque("SUBMIT FORM", "none");
});

test("application questions follow the final spec order and limits", async ({
    page
}, testInfo) => {
    await mockApi(page, draft, testInfo);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#application-questions$/);

    await expect(
        page.getByRole("heading", { name: "APPLICATION QUESTIONS" })
    ).toHaveCSS("text-shadow", "rgba(58, 11, 81, 0.8) 0px 6px 0px");
    const essays = page.locator("textarea[name^=application]");
    await expect(essays.first()).toHaveAttribute("name", "application3");
    const questionGap = await essays
        .first()
        .evaluate(
            el => getComputedStyle(el.closest(".MuiGrid-container")!).rowGap
        );
    const isMobile = testInfo.project.name === "mobile";
    expect(questionGap).toBe(isMobile ? "32px" : "44px");
    // The opening essay comes before the ranking and the resume, too.
    const order = await page.evaluate(() => {
        const at = (sel: string) => document.querySelector(sel)!;
        const essay = at("textarea[name=application3]");
        return ["[name=interestAreas]", "input[name=hasResume]"].map(
            sel =>
                !!(
                    essay.compareDocumentPosition(at(sel)) &
                    Node.DOCUMENT_POSITION_FOLLOWING
                )
        );
    });
    expect(order).toEqual([true, true]);
    await expect(
        page.getByText(
            "Why are you interested in attending hackathons, and what do you hope to gain out of HackIllinois?"
        )
    ).toBeVisible();
    await expect(
        page.getByText(
            "Upload any supplemental materials that you think might provide more context"
        )
    ).toBeVisible();
    for (const [field, limit, guidance] of [
        ["application3", 500, "~50 words"],
        ["application1", 1500, "~150 words"],
        ["application2", 1500, "~150 words"],
        ["applicationOptional", 2000, "Optional, ~200 words"]
    ] as const) {
        const essay = page.locator(`textarea[name=${field}]`);
        await expect(essay).toHaveAccessibleName(new RegExp(guidance + "$"));
        await expect(essay).toHaveAttribute("maxlength", String(limit));
        await essay.fill("");
        await expect(essay).toHaveAccessibleDescription(
            `${limit} characters left`
        );
        await essay.pressSequentially("abc");
        await expect(essay).toHaveAccessibleDescription(
            `${limit - 3} characters left`
        );
        await essay.fill("x".repeat(limit + 1));
        await expect(essay).toHaveValue("x".repeat(limit));
        await expect(essay).toHaveAccessibleDescription("0 characters left");
        const geometry = await essay.locator("..").evaluate(input => {
            const box = input.getBoundingClientRect();
            const counter = input
                .querySelector('[id$="-count"]')!
                .getBoundingClientRect();
            return {
                belowMidpoint: counter.top > box.top + box.height / 2,
                bottomInset: Math.round(box.bottom - counter.bottom),
                rightInset: box.right - counter.right
            };
        });
        expect(geometry.belowMidpoint).toBe(true);
        expect(geometry.bottomInset).toBeGreaterThanOrEqual(8);
        expect(geometry.rightInset).toBeGreaterThanOrEqual(12);
        expect(geometry.rightInset).toBeLessThanOrEqual(32);
        await essay.press("End");
        await essay.press("Backspace");
        await expect(essay).toHaveAccessibleDescription("1 character left");
    }

    await uploadResume(page);
    await essays.first().fill(words(51));
    await next(page, testInfo, "ATTENDING");
    await expect(page).toHaveURL(/#attending-hackillinois$/);
    const reviewButton = page.getByRole("button", {
        name: isMobile ? "NEXT" : "REVIEW",
        exact: true
    });
    const plankLabel = reviewButton.getByText(isMobile ? "NEXT" : "REVIEW", {
        exact: true
    });
    await expect(plankLabel).toHaveCSS("font-size", isMobile ? "18px" : "24px");
    await expect(plankLabel).toHaveCSS("font-weight", "400");
    await expect(plankLabel).toHaveCSS("-webkit-text-stroke-width", "1px");
    await expect(plankLabel).toHaveCSS(
        "text-shadow",
        "rgba(0, 0, 0, 0.7) 0px 2px 1px"
    );
    await expect(reviewButton.locator("[aria-hidden]")).toHaveCSS(
        "background-image",
        /right-sunset7\.svg/
    );
    await expect(
        page.getByText("In what ways would you like to get involved with VCs?")
    ).toBeVisible();
    await expect(
        page.getByPlaceholder("Share your ideas or suggestions with us!")
    ).toBeVisible();
    const suggestions = page.getByRole("textbox", {
        name: /^What new activities/
    });
    await expect(suggestions).toHaveAccessibleName(/Optional, ~100 words$/);
    await expect(suggestions).toHaveAttribute("maxlength", "1500");
    await suggestions.fill("x".repeat(1501));
    await expect(suggestions).toHaveValue("x".repeat(1500));
    await expect(suggestions).toHaveAccessibleDescription("0 characters left");
    await suggestions.fill("More hardware workshops");
    await expect(suggestions).toHaveAccessibleDescription(
        "1477 characters left"
    );
    await expect(page.locator("textarea[name=hardwareInterest]")).toHaveCount(
        0
    );
    const survey = page.getByRole("link", { name: "brief interest form" });
    const hardware = survey.locator("..");
    await expect(hardware).toHaveText(
        "Interested in building a hardware project during the hackathon? Fill out this brief interest form to let us know what components you’d like to use! Your responses will help us determine what hardware to source and make available during the event."
    );
    const hardwareFollowsSuggestions = await hardware.evaluate(el =>
        Boolean(
            document
                .querySelector("textarea[name=eventSuggestions]")!
                .compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING
        )
    );
    expect(hardwareFollowsSuggestions).toBe(true);
    await expect(hardware).toHaveCSS(
        "font-size",
        await page
            .getByText(/^What new activities/)
            .evaluate(el => getComputedStyle(el).fontSize)
    );
    await expect(survey).toHaveAttribute(
        "href",
        "https://docs.google.com/forms/d/e/1FAIpQLSdIa_gWdOqxJYPPtwq1R4JE-73zV955AR1f090xjdY6o7i-4Q/viewform"
    );
    await page
        .getByRole("button", {
            name: testInfo.project.name === "mobile" ? "BACK" : "APPLICATION",
            exact: true
        })
        .click();
    await expect(page.getByText("resume.pdf", { exact: true })).toBeVisible();
    await page.locator("input[type=file][name=hasResume]").setInputFiles({
        name: "replacement.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("Not a PDF")
    });
    await expect(page.getByText("Please upload a PDF file.")).toBeVisible();
    await expect(
        page.getByText("Previous upload is still attached.")
    ).toBeVisible();
    await expect(page.getByText("resume.pdf", { exact: true })).toBeVisible();
    await uploadResume(page);
    await expect(page.getByText("Please upload a PDF file.")).toHaveCount(0);
});

test("legacy drafts over the character cap must be edited before continuing", async ({
    page
}, testInfo) => {
    const overLimit = "x".repeat(501);
    await mockApi(page, { ...draft, application3: overLimit }, testInfo);
    await page.goto("/register/general");
    const response = page.locator("textarea[name=application3]");
    await expect(response).toHaveValue(overLimit);
    await expect(response).toHaveAccessibleDescription("0 characters left");
    await uploadResume(page);
    await next(page, testInfo, "ATTENDING");
    await expect(
        page.getByText("Response cannot be over 500 characters")
    ).toBeVisible();
    await expect(page).toHaveURL(/#application-questions$/);
    await response.fill("x".repeat(500));
    await next(page, testInfo, "ATTENDING");
    await expect(page).toHaveURL(/#attending-hackillinois$/);
});

test("conditional first-hackathon response uses its character cap", async ({
    page
}, testInfo) => {
    await mockApi(page, { ...draft, hackathonsParticipated: "0" }, testInfo);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#background-information$/);
    const response = page.locator("textarea[name=firstHackathonReason]");
    await expect(response).toHaveAccessibleName(/~150 words$/);
    await expect(
        page.getByText(
            "A response to this question is required to be eligible for the beginner-level prize.",
            { exact: true }
        )
    ).toBeVisible();
    await expect(response).toHaveAttribute("maxlength", "1500");
    await expect(response).toHaveAccessibleDescription("1500 characters left");
    await response.fill(" ".repeat(10));
    await next(page, testInfo, "APPLICATION");
    await expect(
        page.getByText("This field is required", { exact: true })
    ).toBeVisible();
    await response.fill("x".repeat(1501));
    await expect(response).toHaveValue("x".repeat(1500));
    await next(page, testInfo, "APPLICATION");
    await expect(page).toHaveURL(/#application-questions$/);
});

test("area interest: one or both, and a preference only when both", async ({
    page
}, testInfo) => {
    await mockApi(
        page,
        {
            ...draft,
            interestSoftware: "",
            interestHardware: "",
            application3: words(50)
        },
        testInfo
    );
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#application-questions$/);
    await uploadResume(page);
    const area = (name: string) =>
        page
            .locator("[name=interestAreas]")
            .getByRole("checkbox", { name, exact: true });
    const preference = page.locator("#interestPreference");

    // Nothing picked: blocked.
    await next(page, testInfo, "ATTENDING");
    await expect(
        page.getByText("Please choose Software, Hardware, or both")
    ).toBeVisible();
    await expect(page).toHaveURL(/#application-questions$/);

    // One area: no follow-up, nothing else gets picked for them.
    await area("Software").check();
    await expect(area("Hardware")).not.toBeChecked();
    await expect(preference).toHaveCount(0);

    // Both: asks which they prefer, with nothing preselected.
    await area("Hardware").check();
    await expect(preference).toBeVisible();
    await expect(preference.getByRole("radio")).toHaveCount(2);
    for (const radio of await preference.getByRole("radio").all()) {
        await expect(radio).not.toBeChecked();
    }
    await next(page, testInfo, "ATTENDING");
    await expect(
        page.getByText("Please choose which one you are more interested in")
    ).toBeVisible();
    await expect(page).toHaveURL(/#application-questions$/);

    await preference.getByRole("radio", { name: "Hardware" }).check();
    await expect(
        page.getByText("Please choose which one you are more interested in")
    ).toHaveCount(0);

    // Unchecking one drops the follow-up again.
    await area("Hardware").uncheck();
    await expect(preference).toHaveCount(0);
    await expect(area("Software")).toBeChecked();
    await next(page, testInfo, "ATTENDING");
    await expect(page).toHaveURL(/#attending-hackillinois$/);
});

test("a ranked draft shows both areas with its preference", async ({
    page
}, testInfo) => {
    await mockApi(
        page,
        {
            ...draft,
            interestSoftware: "2",
            interestHardware: "1",
            application3: words(50)
        },
        testInfo
    );
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#application-questions$/);
    for (const name of ["Software", "Hardware"]) {
        await expect(
            page
                .locator("[name=interestAreas]")
                .getByRole("checkbox", { name, exact: true })
        ).toBeChecked();
    }
    await expect(
        page
            .locator("#interestPreference")
            .getByRole("radio", { name: "Hardware" })
    ).toBeChecked();
});

test("unchecking an area saves it to the draft as 0", async ({
    page
}, testInfo) => {
    const { draftSaves } = await mockApi(
        page,
        {
            ...draft,
            interestSoftware: "1",
            interestHardware: "2",
            application3: words(50)
        },
        testInfo
    );
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#application-questions$/);
    await uploadResume(page);
    await page
        .locator("[name=interestAreas]")
        .getByRole("checkbox", { name: "Hardware", exact: true })
        .uncheck();
    await next(page, testInfo, "ATTENDING");
    await expect(page).toHaveURL(/#attending-hackillinois$/);
    // Adonix only updates the fields it is sent, so the cleared area must be
    // sent as "0" (it rejects "") or the stored "2" would come back on reload.
    await expect
        .poll(() => draftSaves.at(-1))
        .toMatchObject({ interestSoftware: "1", interestHardware: "0" });
});

test("race options match the final spec", async ({ page }, testInfo) => {
    await mockApi(page, personal, testInfo);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#background-information$/);
    // Gender is the first dropdown on the page, Race / Ethnicity the second.
    await page.getByRole("combobox").nth(1).click();
    await expect(page.getByRole("option")).toHaveText([
        "American Indian or Alaskan Native",
        "Asian",
        "Black or African American",
        "Hispanic or Latinx",
        "I choose not to disclose",
        "Middle Eastern or North African",
        "Native Hawaiian or Other Pacific Islander",
        "White"
    ]);
    // Select all that apply.
    await page.getByRole("option", { name: "Asian", exact: true }).click();
    await page.getByRole("option", { name: "White", exact: true }).click();
    // Keyboard: Enter picks the highlighted option and the menu stays open;
    // Tab then moves on without undoing that pick.
    await page.keyboard.type("Black");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    const chip = (name: string) =>
        page.locator(".MuiChip-root", { hasText: new RegExp(`^${name}$`) });
    await expect(chip("Asian")).toBeVisible();
    await expect(chip("White")).toBeVisible();
    await expect(chip("Black or African American")).toBeVisible();

    // Not disclosing replaces the other answers, and vice versa.
    await page.getByRole("combobox").nth(1).click();
    await page
        .getByRole("option", { name: "I choose not to disclose" })
        .click();
    await expect(page.locator(".MuiChip-root")).toHaveText([
        "I choose not to disclose"
    ]);
    await page.getByRole("option", { name: "Asian", exact: true }).click();
    await expect(page.locator(".MuiChip-root")).toHaveText(["Asian"]);
});

test("a draft with a retired race option asks again", async ({
    page
}, testInfo) => {
    await mockApi(
        page,
        { ...draft, race: ["Two or More Races"], application3: words(50) },
        testInfo
    );
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#background-information$/);
    await expect(page.locator(".MuiChip-root")).toHaveCount(0);
});

test("one area suffices to submit with optional answers blank", async ({
    page
}, testInfo) => {
    const { submitted, newsletterSubs } = await mockApi(
        page,
        { ...draft, interestHardware: "0", application3: words(50) },
        testInfo
    );
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#application-questions$/);
    await expect(
        page.getByText(
            "Would you like to be considered for HackOutlaws Pro Level?"
        )
    ).toBeVisible();
    await page.locator("#pro input[type=checkbox]").check();
    await uploadResume(page);
    await next(page, testInfo, "ATTENDING");
    await expect(page).toHaveURL(/#attending-hackillinois$/);
    const attending = page.getByRole("heading", {
        name: "ATTENDING HACKILLINOIS"
    });
    await expect(attending).toHaveCSS(
        "text-shadow",
        "rgba(28, 10, 73, 0.8) 0px 6px 0px"
    );
    await expect(
        page
            .locator("#travelAcknowledge")
            .getByText(
                /^If you attend HackIllinois, you are responsible for arranging your own transportation and any accommodations outside of the designated overnight venue\.\*$/
            )
    ).toBeVisible();
    await page
        .getByRole("checkbox", { name: "I understand", exact: true })
        .check();
    await next(page, testInfo, "REVIEW");
    await expect(page).toHaveURL(/#review-and-submit$/);
    const review = page.getByRole("heading", { name: "REVIEW & SUBMIT" });
    await expect(review).toHaveCSS(
        "text-shadow",
        "rgb(28, 49, 50) 0px 6px 0px"
    );
    await expect(
        page.getByRole("checkbox", {
            name: "I have reviewed my information to ensure it is correct.",
            exact: true
        })
    ).toBeVisible();
    await expect(
        page.getByText(
            /^Review your responses before submitting, as changes cannot be made afterward\. The priority deadline is January 15, 2027, and the general deadline is January 29, 2027, both at 11:59 p\.m\. CT\.$/
        )
    ).toBeVisible();
    await page
        .getByRole("button", { name: "Show Attending HackIllinois" })
        .click();
    await expect(page.getByText("VC involvement (optional)")).toBeVisible();
    await expect(page.getByText("Event suggestions (optional)")).toBeVisible();
    await expect(
        page.getByText("Previous hardware response", { exact: true })
    ).toHaveCount(0);
    await page
        .getByRole("button", { name: "Show Application Questions" })
        .click();
    await expect(page.getByText("Software", { exact: true })).toBeVisible();

    const legalLinks = page.locator("#legalAcknowledge a");
    await expect(legalLinks).toHaveText([
        "Privacy Policy",
        "Terms & Conditions",
        "Code of Conduct",
        "Complaint Procedures"
    ]);
    const legalTabs = [
        "privacy-policy",
        "terms-and-conditions",
        "code-of-conduct",
        "complaint-procedures"
    ];
    for (const [i, link] of (await legalLinks.all()).entries()) {
        await expect(link).toHaveAttribute(
            "href",
            `/legal?tab=${legalTabs[i]}`
        );
    }

    await expect(page.getByText("Newsletter Opt-In")).toHaveCount(0);
    await expect(
        page.getByText(/in order to be considered for HackOutlaws Pro Level/)
    ).toBeVisible();

    for (const field of [
        "proChallengeAcknowledge",
        "reviewedAcknowledge",
        "codeOfConductAcknowledge",
        "mlhDataSharingAcknowledge",
        "legalAcknowledge"
    ]) {
        await page.locator(`#${field} input[type=checkbox]`).check();
    }
    await page
        .getByRole("button", { name: /submit/i })
        .last()
        .click();
    await expect.poll(() => submitted.length).toBe(1);
    await expect.poll(() => newsletterSubs.length).toBe(2);
    expect(newsletterSubs).toEqual([
        {
            listName: "hackillinois2027_interest",
            emailAddress: signInEmail
        },
        {
            listName: "2027_applicants",
            emailAddress: signInEmail
        }
    ]);
    await expect(page).toHaveURL(/#confirmation$/);
    await expect(
        page.getByText("Application Submitted!", { exact: true })
    ).toBeVisible();
    await expect(
        page.getByText("Thank you for applying to HackIllinois 2027!")
    ).toBeVisible();
    await expect(
        page.getByText("Status updates will be sent to your email.")
    ).toBeVisible();
    await expect(
        page.getByText(
            "Stay tuned for more HackIllinois news on our social media!"
        )
    ).toBeVisible();
    for (const [network, icon] of [
        ["Instagram", "instagram"],
        ["LinkedIn", "linkedin"],
        ["X / Twitter", "twitter"]
    ]) {
        await expect(
            page.getByRole("link", { name: network }).locator("img")
        ).toHaveAttribute("src", `/registration/icons/${icon}.svg`);
    }
    expect(submitted[0]).toMatchObject({
        email: signInEmail,
        race: ["Hispanic or Latinx", "White"],
        vcInvolvement: [],
        hardwareInterest: "Not collected in registration",
        application3: words(50),
        interestSoftware: "1",
        interestHardware: "0"
    });
    expect(submitted[0].eventSuggestions ?? "").toBe("");
    // Non-optional keys of adonix RegistrationApplicationSubmittedRequestSchema;
    // a missing one is a 400 on submit.
    for (const key of [
        "firstName",
        "lastName",
        "age",
        "email",
        "phoneNumber",
        "gender",
        "race",
        "country",
        "school",
        "education",
        "graduate",
        "major",
        "underrepresented",
        "hackathonsParticipated",
        "interestSoftware",
        "interestHardware",
        "application1",
        "application2",
        "application3",
        "attribution",
        "eventInterest",
        "vcInvolvement",
        "hardwareInterest",
        "requestTravelReimbursement",
        "mlhNewsletter"
    ]) {
        expect(submitted[0], key).toHaveProperty(key);
    }
    await expect(page).toHaveURL(/#confirmation$/);
    await expect(
        page
            .getByRole("navigation", { name: "Registration progress" })
            .getByRole("button")
    ).toHaveCount(0);
});

test("an uploaded resume is still there after the tab is reopened", async ({
    page
}, testInfo) => {
    await mockApi(page, { ...draft, userId: "test-user" }, testInfo);
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#application-questions$/);
    await uploadResume(page);

    // Closing the tab and reopening it loads the draft from scratch.
    await page.goto("about:blank");
    await page.goto("/register/general");
    await expect(page.getByText("resume.pdf")).toBeVisible();
    await page.locator("textarea[name=application3]").fill(words(20));
    await next(page, testInfo, "ATTENDING");
    await expect(page).toHaveURL(/#attending-hackillinois$/);

    // Another applicant on the same browser still has to upload their own.
    await page.goto("about:blank");
    await page.route(/\/registration\/draft$/, route =>
        route.fulfill({
            headers: {
                "Access-Control-Allow-Origin":
                    route.request().headers().origin || "*",
                "Access-Control-Allow-Credentials": "true"
            },
            json:
                route.request().method() === "GET"
                    ? {
                          ...draft,
                          userId: "other-user",
                          email: personal.email
                      }
                    : {}
        })
    );
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#application-questions$/);
    await expect(page.getByText("resume.pdf")).toHaveCount(0);
});

test("a newsletter failure is logged and does not block submit", async ({
    page
}, testInfo) => {
    const { submitted, newsletterSubs } = await mockApi(
        page,
        { ...draft, application3: words(50) },
        testInfo,
        500
    );
    const errors: string[] = [];
    const dialogs: string[] = [];
    page.on("dialog", dialog => {
        dialogs.push(dialog.message());
        void dialog.dismiss();
    });
    page.on("console", msg => {
        if (msg.type() === "error") errors.push(msg.text());
    });
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#application-questions$/);
    await uploadResume(page);
    await next(page, testInfo, "ATTENDING");
    await page.getByText("I understand", { exact: true }).click();
    await next(page, testInfo, "REVIEW");
    await expect(page).toHaveURL(/#review-and-submit$/);
    for (const field of [
        "reviewedAcknowledge",
        "codeOfConductAcknowledge",
        "mlhDataSharingAcknowledge",
        "legalAcknowledge"
    ]) {
        await page.locator(`#${field} input[type=checkbox]`).check();
    }
    await page
        .getByRole("button", { name: /submit/i })
        .last()
        .click();

    await expect.poll(() => submitted.length).toBe(1);
    // Both lists are tried even when the first one fails.
    await expect.poll(() => newsletterSubs.length).toBe(2);
    expect(newsletterSubs.map(s => s.listName)).toEqual([
        "hackillinois2027_interest",
        "2027_applicants"
    ]);
    await expect(page.getByText(/newsletter/i)).toHaveCount(0);
    expect(dialogs).toEqual([]);
    await expect
        .poll(() => errors.some(e => e.includes("[newsletter]")))
        .toBe(true);
    expect(errors.some(e => e.includes(signInEmail))).toBe(false);
});

for (const scenario of [
    {
        name: "saved response lost",
        outcome: "saved-response-lost",
        email: signInEmail
    },
    { name: "successful response", outcome: "success", email: signInEmail },
    { name: "submission rejected", outcome: "rejected", email: signInEmail },
    {
        name: "already submitted",
        outcome: "already-submitted",
        email: signInEmail
    },
    {
        name: "different account response",
        outcome: "different-account",
        email: signInEmail
    },
    { name: "account email missing", outcome: "success", email: "" }
] as const) {
    test(`registration email follows the saved account address: ${scenario.name}`, async ({
        page
    }, testInfo) => {
        const savedEmail = "verified-session@example.com";
        const { submitted, newsletterSubs, draftSaves, submissionReads } =
            await mockApi(
                page,
                { ...draft, email: undefined, application3: words(50) },
                testInfo,
                200,
                scenario.outcome,
                scenario.email,
                savedEmail
            );
        await page.goto("/register/general");
        await expect(page).toHaveURL(/#application-questions$/);
        await uploadResume(page);
        await next(page, testInfo, "ATTENDING");
        await page.getByText("I understand", { exact: true }).click();
        await next(page, testInfo, "REVIEW");
        await expect(page).toHaveURL(/#review-and-submit$/);
        for (const field of [
            "reviewedAcknowledge",
            "codeOfConductAcknowledge",
            "mlhDataSharingAcknowledge",
            "legalAcknowledge"
        ]) {
            await page.locator(`#${field} input[type=checkbox]`).check();
        }
        await page
            .getByRole("button", { name: /submit/i })
            .last()
            .click();
        expect(draftSaves.length).toBeGreaterThan(0);
        expect(draftSaves.every(body => !("email" in body))).toBe(true);

        if (!scenario.email) {
            await expect(
                page.getByText(/sign-in account needs a valid email/)
            ).toBeVisible();
            expect(submitted).toEqual([]);
            expect(newsletterSubs).toEqual([]);
            expect(submissionReads).toHaveLength(1);
        } else if (
            scenario.outcome === "rejected" ||
            scenario.outcome === "different-account"
        ) {
            await expect(
                page.getByText("Could not submit your application")
            ).toBeVisible();
            await expect(page).toHaveURL(/#review-and-submit$/);
            expect(submitted).toHaveLength(1);
            expect(newsletterSubs).toEqual([]);
        } else if (scenario.outcome === "already-submitted") {
            await expect(page).toHaveURL(/#confirmation$/);
            expect(submitted).toHaveLength(1);
            expect(newsletterSubs).toEqual([]);
        } else {
            await expect(page).toHaveURL(/#confirmation$/);
            expect(submitted).toHaveLength(1);
            expect(submitted[0].email).toBe(signInEmail);
            await expect.poll(() => newsletterSubs.length).toBe(2);
            expect(newsletterSubs).toEqual([
                {
                    listName: "hackillinois2027_interest",
                    emailAddress: savedEmail
                },
                { listName: "2027_applicants", emailAddress: savedEmail }
            ]);
            await page.reload();
            await expect(
                page.getByText("Status updates will be sent to your email.")
            ).toBeVisible();
            expect(newsletterSubs).toHaveLength(2);
        }
        if (localAnalytics) {
            const needsRetry =
                !scenario.email ||
                scenario.outcome === "rejected" ||
                scenario.outcome === "different-account";
            expect(
                await page.evaluate(
                    key => localStorage.getItem(key) !== null,
                    timingKey
                )
            ).toBe(needsRetry);
        }
    });
}

test("a pending autosave does not fire after submit", async ({
    page
}, testInfo) => {
    const { submitted, lateDraftSaves } = await mockApi(
        page,
        { ...draft, application3: words(50) },
        testInfo
    );
    await page.clock.install();
    await page.goto("/register/general");
    await expect(page).toHaveURL(/#application-questions$/);
    await uploadResume(page);
    await next(page, testInfo, "ATTENDING");
    await page.getByText("I understand", { exact: true }).click();
    await next(page, testInfo, "REVIEW");
    await expect(page).toHaveURL(/#review-and-submit$/);
    // Ticking these starts the ten-second autosave timer.
    for (const field of [
        "reviewedAcknowledge",
        "codeOfConductAcknowledge",
        "mlhDataSharingAcknowledge",
        "legalAcknowledge"
    ]) {
        await page.locator(`#${field} input[type=checkbox]`).check();
    }
    await page
        .getByRole("button", { name: /submit/i })
        .last()
        .click();
    await expect.poll(() => submitted.length).toBe(1);
    await expect(page).toHaveURL(/#confirmation$/);

    await page.clock.runFor(11_000);
    await expect(page.getByText(/already submitted/i)).toHaveCount(0);
    expect(lateDraftSaves).toEqual([]);
});
