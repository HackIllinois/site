import {
    ANALYTICS_BOOTSTRAP_COOKIE,
    ANALYTICS_ENABLED,
    POSTHOG_COOKIE,
    POSTHOG_HOST,
    POSTHOG_PROJECT_TOKEN
} from "@/util/analytics-config";
import { API_BASE_URL, LOCAL_AUTH_ENABLED } from "@/util/api-config";
import {
    IN_APP_CONTINUE_PARAM,
    IN_APP_CONTINUE_VALUE,
    OPEN_IN_BROWSER_PATH,
    REFERRAL_COOKIE,
    REFERRAL_COOKIE_MAX_AGE,
    REFERRAL_PARAM,
    isInAppBrowser,
    parseReferralCode,
    referralCookieDomain
} from "@/util/referral";
import { NextFetchEvent, NextRequest, NextResponse } from "next/server";

// Adonix sets the sign-in cookie on its own registrable domain, e.g.
// "hackillinois.org" for adonix.hackillinois.org.
const AUTH_COOKIE_DOMAIN = new URL(API_BASE_URL).hostname
    .split(".")
    .slice(-2)
    .join(".");

/** Whether a browser sends the Adonix sign-in cookie to this site host. */
const receivesAuthCookie = (hostname: string) =>
    hostname === AUTH_COOKIE_DOMAIN ||
    hostname.endsWith(`.${AUTH_COOKIE_DOMAIN}`);

/** The anonymous id posthog-js keeps for this browser, if it has one. */
function readPosthogId(request: NextRequest): string | null {
    const raw = request.cookies.get(POSTHOG_COOKIE)?.value;
    if (!raw) return null;
    try {
        const id = JSON.parse(decodeURIComponent(raw)).distinct_id;
        return typeof id === "string" && id ? id : null;
    } catch {
        return null;
    }
}

/**
 * Sends the analytics event `login_redirected`: a signed-out visitor asked
 * for a protected page and is sent to Google sign-in.
 *
 * The redirect happens before any page code runs, so the browser cannot
 * record it. Without this event we cannot see how many people leave at the
 * Google sign-in screen. It never delays or fails the redirect.
 */
function trackLoginRedirect(
    request: NextRequest,
    event: NextFetchEvent,
    response: NextResponse,
    pathname: string
) {
    if (!ANALYTICS_ENABLED) return;
    try {
        // Count page navigations by a person only. Link prefetches, data
        // requests, crawlers and link previews do not send these headers.
        const purpose =
            request.headers.get("sec-purpose") ??
            request.headers.get("purpose");
        if (
            request.headers.get("sec-fetch-mode") !== "navigate" ||
            purpose?.includes("prefetch")
        ) {
            return;
        }

        let distinctId = readPosthogId(request);
        if (!distinctId) {
            // A first visit: make an id and hand it to the browser, so that
            // posthog-js continues with it after the sign-in (initAnalytics).
            distinctId =
                request.cookies.get(ANALYTICS_BOOTSTRAP_COOKIE)?.value ||
                crypto.randomUUID();
            response.cookies.set(ANALYTICS_BOOTSTRAP_COOKIE, distinctId, {
                path: "/",
                maxAge: 60 * 60,
                sameSite: "lax",
                secure: true
            });
        }

        event.waitUntil(
            fetch(`${POSTHOG_HOST}/i/v0/e/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                // The response is already on its way. This only limits how
                // long the background request can stay open.
                signal: AbortSignal.timeout(3000),
                body: JSON.stringify({
                    api_key: POSTHOG_PROJECT_TOKEN,
                    event: "login_redirected",
                    distinct_id: distinctId,
                    properties: {
                        path: pathname,
                        $current_url: new URL(pathname, request.url).toString(),
                        $pathname: pathname,
                        // Same as the browser: no person profile until sign-in.
                        $process_person_profile: false,
                        // The request comes from our server, not the visitor.
                        $geoip_disable: true,
                        $lib: "site-middleware"
                    }
                })
            }).catch(() => undefined)
        );
    } catch {
        // Analytics must never break sign-in.
    }
}

/**
 * Keeps the code of a referral link (?ref=<code>, see util/referral.ts) in a
 * cookie. The pages do this too, but a redirect from here happens before any
 * page code runs.
 */
function keepReferralCode(
    response: NextResponse,
    code: string | null,
    hostname: string
): NextResponse {
    if (!code) return response;
    const domain = referralCookieDomain(hostname);
    response.cookies.set(REFERRAL_COOKIE, code, {
        path: "/",
        maxAge: REFERRAL_COOKIE_MAX_AGE,
        sameSite: "lax",
        secure: true,
        ...(domain ? { domain } : {})
    });
    return response;
}

export function middleware(request: NextRequest, event: NextFetchEvent) {
    const { searchParams } = request.nextUrl;
    // The Host header, not nextUrl: the dev server reports its own bind
    // address in nextUrl whatever host the browser asked for.
    const hostname = (
        request.headers.get("host") ?? request.nextUrl.host
    ).replace(/:\d+$/, "");
    const referralCode = parseReferralCode(searchParams.get(REFERRAL_PARAM));

    const response = checkSignIn(request, event, hostname, referralCode);
    return keepReferralCode(response, referralCode, hostname);
}

function checkSignIn(
    request: NextRequest,
    event: NextFetchEvent,
    hostname: string,
    referralCode: string | null
): NextResponse {
    const { pathname, search, searchParams } = request.nextUrl;

    // In local development with mock users, allow access to render local dev sign-in controls.
    if (LOCAL_AUTH_ENABLED) {
        return NextResponse.next();
    }

    // Cloudflare preview deployments (*.workers.dev) and localhost never
    // receive the sign-in cookie, so checking for it here would send a
    // signed-in visitor back to Google forever. Let the page check sign-in
    // from the browser instead, where the cookie does reach Adonix.
    if (!receivesAuthCookie(hostname)) {
        return NextResponse.next();
    }

    // Skip explicitly public routes that match prefix patterns.
    if (
        pathname.startsWith("/profile-unavailable") ||
        pathname.startsWith("/rsvp-unavailable") ||
        pathname.startsWith("/registration-closed") ||
        pathname === "/challenge" ||
        pathname === "/challenge/landing-page"
    ) {
        return NextResponse.next();
    }

    // Check for auth token in cookies, query parameters, or authorization header.
    const hasAuthToken = Boolean(
        request.cookies.get("jwt")?.value ||
        request.cookies.get("token")?.value ||
        searchParams.get("token") ||
        searchParams.get("jwt") ||
        request.headers.get("authorization")?.startsWith("Bearer ")
    );

    if (hasAuthToken) {
        return NextResponse.next();
    }

    // Avoid redirect loops if the request returned with an error parameter.
    if (searchParams.has("error")) {
        return NextResponse.next();
    }

    // Google refuses sign-in inside the Instagram and TikTok apps. Ask the
    // visitor to open the page in their phone's browser, and keep the
    // referral code on the link they copy: the cookie does not go with them.
    if (
        isInAppBrowser(request.headers.get("user-agent")) &&
        searchParams.get(IN_APP_CONTINUE_PARAM) !== IN_APP_CONTINUE_VALUE
    ) {
        // A visitor who came through a link and then pressed Register has
        // the code in the cookie only.
        const code =
            referralCode ??
            parseReferralCode(request.cookies.get(REFERRAL_COOKIE)?.value);
        const target = new URL(OPEN_IN_BROWSER_PATH, request.url);
        target.searchParams.set("next", pathname);
        if (code) target.searchParams.set(REFERRAL_PARAM, code);
        return NextResponse.redirect(target);
    }

    // Redirect directly to Google OAuth on Adonix before rendering protected page UI.
    // /register goes to the form, with the referral code still on the URL.
    const callbackPath =
        pathname === "/register"
            ? "/register/general" +
              (referralCode ? `?${REFERRAL_PARAM}=${referralCode}` : "")
            : `${pathname}${search}`;
    const callbackUrl = new URL(callbackPath, request.url).toString();
    const authUrl = `${API_BASE_URL}/auth/login/google/?redirect=${encodeURIComponent(callbackUrl)}`;

    const response = NextResponse.redirect(new URL(authUrl));
    trackLoginRedirect(request, event, response, pathname);
    return response;
}

export const config = {
    matcher: [
        "/register",
        "/register/:path*",
        "/profile",
        "/profile/:path*",
        "/profile-setup",
        "/profile-setup/:path*",
        "/rsvp",
        "/rsvp/:path*",
        "/challenge/description",
        "/challenge/result/:path*"
    ]
};
