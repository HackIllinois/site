import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, "..");
const outDir = join(repoRoot, "docs", "pr-672-footer-before-after");
const BASE = process.env.SITE_BASE_URL || "http://127.0.0.1:3028";

const footerPaths = [
    "components/Footer/Footer.module.scss",
    "app/globals.scss",
    "app/layout.tsx",
    "app/legal/legal.module.scss"
];

const backupDir = join(repoRoot, ".tmp-footer-swap");
mkdirSync(outDir, { recursive: true });

function backupAfter() {
    mkdirSync(backupDir, { recursive: true });
    for (const p of footerPaths) {
        const full = join(repoRoot, p);
        writeFileSync(
            join(backupDir, p.replace(/[/\\]/g, "__")),
            readFileSync(full)
        );
    }
}

function restoreAfter() {
    for (const p of footerPaths) {
        const bak = join(backupDir, p.replace(/[/\\]/g, "__"));
        if (existsSync(bak)) {
            writeFileSync(join(repoRoot, p), readFileSync(bak));
        }
    }
}

function checkoutMainFooter() {
    execSync(`git checkout origin/main -- ${footerPaths.join(" ")}`, {
        cwd: repoRoot,
        stdio: "inherit"
    });
}

async function mockRegistrationApi(page) {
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
            let data = {};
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
                    phoneNumber: "2175550100"
                };
            } else if (path === "/registration") {
                status = 404;
                data = { error: "NotFound" };
            }
            await route.fulfill({ status, headers, json: data });
        }
    );
}

async function shotFooter(page, name) {
    const footer = page.locator("#site-footer");
    await footer.waitFor({ state: "visible", timeout: 60000 });
    await footer.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    const box = await footer.boundingBox();
    if (!box) throw new Error("no footer box for " + name);
    await page.screenshot({
        path: join(outDir, `${name}.png`),
        clip: {
            x: Math.max(0, box.x - 24),
            y: Math.max(0, box.y - 100),
            width: Math.min(1440, box.width + 48),
            height: box.height + 48
        },
        type: "png"
    });
    console.log("wrote", name);
}

async function captureSet(prefix) {
    const browser = await chromium.launch({
        channel: "chrome",
        headless: true
    });
    const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 2
    });
    const page = await context.newPage();

    await page.goto(`${BASE}/legal`, {
        waitUntil: "domcontentloaded",
        timeout: 120000
    });
    await page.waitForTimeout(1500);
    await shotFooter(page, `${prefix}-legal`);

    await page.goto(`${BASE}/`, {
        waitUntil: "domcontentloaded",
        timeout: 120000
    });
    await page.waitForTimeout(2000);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(2000);
    await shotFooter(page, `${prefix}-home`);

    await context.addCookies([
        { name: "jwt", value: "browser-test-token", url: BASE }
    ]);
    await mockRegistrationApi(page);
    await page.goto(`${BASE}/register/general#background-information`, {
        waitUntil: "domcontentloaded",
        timeout: 120000
    });
    await page.waitForTimeout(2500);
    await shotFooter(page, `${prefix}-register-background`);

    await browser.close();
}

async function waitForServer() {
    for (let i = 0; i < 90; i++) {
        try {
            const res = await fetch(BASE, {
                signal: AbortSignal.timeout(3000)
            });
            if (res.status < 500) return;
        } catch {
            /* retry */
        }
        await new Promise(r => setTimeout(r, 2000));
    }
    throw new Error(`Server not ready at ${BASE}`);
}

async function main() {
    await waitForServer();
    backupAfter();
    try {
        checkoutMainFooter();
        console.log("Capturing BEFORE (main gradient footer)...");
        await pagePauseForHmr();
        await captureSet("before");
        restoreAfter();
        console.log("Capturing AFTER (glass footer)...");
        await pagePauseForHmr();
        await captureSet("after");
    } finally {
        restoreAfter();
    }
    await buildComparisons();
}

async function pagePauseForHmr() {
    await new Promise(r => setTimeout(r, 8000));
}

async function buildComparisons() {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
        viewport: { width: 1500, height: 900 },
        deviceScaleFactor: 1
    });
    const pairs = [
        ["legal", "Legal"],
        ["home", "Home (frontier)"],
        ["register-background", "Registration — background step"]
    ];
    for (const [slug, label] of pairs) {
        const html = `<!DOCTYPE html><html><head><style>
*{box-sizing:border-box}
body{margin:0;padding:12px;background:#1a1a1a;color:#fff;font-family:system-ui,sans-serif}
#card{display:inline-block;max-width:100%}
h1{font-size:17px;font-weight:600;margin:0 0 10px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.cell{border:1px solid #444;border-radius:8px;overflow:hidden;background:#0d0d0d}
.cap{padding:6px 10px;font-size:11px;font-weight:600}
.cap.before{color:#f4a582}.cap.after{color:#8fd4a8}
img{display:block;width:100%;height:auto;vertical-align:bottom}
</style></head><body>
<div id="card">
<h1>${label}</h1>
<div class="grid">
<div class="cell"><div class="cap before">Before — solid gradient</div><img src="file:///${join(outDir, `before-${slug}.png`).replace(/\\/g, "/")}"/></div>
<div class="cell"><div class="cap after">After — glass</div><img src="file:///${join(outDir, `after-${slug}.png`).replace(/\\/g, "/")}"/></div>
</div></div></body></html>`;
        const htmlPath = join(outDir, `compare-${slug}.html`);
        writeFileSync(htmlPath, html);
        await page.goto(`file:///${htmlPath.replace(/\\/g, "/")}`, {
            waitUntil: "load"
        });
        await page.waitForTimeout(400);
        const card = page.locator("#card");
        await card.screenshot({
            path: join(outDir, `compare-${slug}.png`),
            type: "png"
        });
        console.log("wrote compare-" + slug + ".png");
    }
    await browser.close();
}

main().catch(err => {
    restoreAfter();
    console.error(err);
    process.exit(1);
});
