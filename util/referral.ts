// Referral links: hackillinois.org/?ref=<code>
//
// Staff give a link to a person outside HackIllinois, who shares it. When a
// visitor opens the link, we keep the code in a cookie. When the visitor
// signs in on the registration page, we send the code to Adonix, which marks
// the application as referred through that link.
//
// The cookie is needed because the visitor does not always go straight from
// the link to the registration page: they can look at the landing page first,
// or come back another day. The URL is still the better source, because it
// survives a move from an in-app browser to the phone's browser, and a cookie
// does not. So the code in the URL wins over the code in the cookie.
//
// This file has no imports, so that middleware.ts can use it too.

/** The query parameter of a referral link. */
export const REFERRAL_PARAM = "ref";

export const REFERRAL_COOKIE = "referral_code";

/** 30 days, in seconds. */
export const REFERRAL_COOKIE_MAX_AGE = 30 * 24 * 60 * 60;

const MAX_CODE_LENGTH = 40;
// The same rule as Adonix: letters, digits and hyphens, no hyphen at an end.
const CODE_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

/**
 * The code in its stored form (lower case), or null if the text cannot be a
 * referral code. Adonix decides if the code is a link that exists.
 */
export function parseReferralCode(
    raw: string | null | undefined
): string | null {
    if (typeof raw !== "string") return null;
    const code = raw.trim().toLowerCase();
    if (code.length === 0 || code.length > MAX_CODE_LENGTH) return null;
    return CODE_PATTERN.test(code) ? code : null;
}

/**
 * The cookie domain that lets hackillinois.org and register.hackillinois.org
 * share the code. Null for other hosts (localhost, preview deployments),
 * where the cookie stays on that host.
 */
export function referralCookieDomain(hostname: string): string | null {
    const site = "hackillinois.org";
    return hostname === site || hostname.endsWith(`.${site}`) ? site : null;
}

// In-app browsers (the page opens inside the Instagram or TikTok app). Google
// refuses sign-in there, so we ask the visitor to open the page in their
// phone's browser first. The list is short on purpose: a wrong match stops a
// person who could have signed in.
const IN_APP_BROWSER_PATTERN =
    /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok/i;

export function isInAppBrowser(userAgent: string | null | undefined): boolean {
    return Boolean(userAgent && IN_APP_BROWSER_PATTERN.test(userAgent));
}

/** Where a visitor in an in-app browser is sent in place of Google sign-in. */
export const OPEN_IN_BROWSER_PATH = "/open-in-browser";

/**
 * A visitor in an in-app browser chose to continue there. Set on the URL by
 * the link on the open-in-browser page; middleware.ts then lets them through.
 */
export const IN_APP_CONTINUE_PARAM = "inapp";
export const IN_APP_CONTINUE_VALUE = "continue";

// ---- Browser only ----

function readCookie(name: string): string | null {
    const prefix = `${name}=`;
    const found = document.cookie
        .split("; ")
        .find(part => part.startsWith(prefix));
    return found ? decodeURIComponent(found.slice(prefix.length)) : null;
}

function writeCookie(value: string, maxAge: number): void {
    const domain = referralCookieDomain(window.location.hostname);
    document.cookie = [
        `${REFERRAL_COOKIE}=${value}`,
        "path=/",
        `max-age=${maxAge}`,
        "samesite=lax",
        ...(domain ? [`domain=${domain}`] : []),
        ...(window.location.protocol === "https:" ? ["secure"] : [])
    ].join("; ");
}

/** The valid code in the URL of this page, or null. */
export function referralCodeInUrl(): string | null {
    try {
        return parseReferralCode(
            new URLSearchParams(window.location.search).get(REFERRAL_PARAM)
        );
    } catch {
        return null;
    }
}

/**
 * Keeps the code from the URL of this page in the cookie. A newer code
 * replaces an older one. Returns the code, or null if the URL has none.
 */
export function captureReferralCode(): string | null {
    try {
        const code = referralCodeInUrl();
        if (code) writeCookie(code, REFERRAL_COOKIE_MAX_AGE);
        return code;
    } catch {
        return null;
    }
}

/** The code to send to Adonix: the URL first, then the cookie. */
export function pendingReferralCode(): string | null {
    try {
        return (
            referralCodeInUrl() ??
            parseReferralCode(readCookie(REFERRAL_COOKIE))
        );
    } catch {
        return null;
    }
}

/** Removes the cookie, after Adonix has answered for its code. */
export function clearReferralCode(): void {
    try {
        writeCookie("", 0);
    } catch {
        // Ignore.
    }
}
