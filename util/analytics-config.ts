// PostHog settings. Read once here; import the constants everywhere else.
// The project token is public (it can only send events), so it is safe in a
// NEXT_PUBLIC_ variable. Never put a personal API key (phx_...) in this repo.
//
// This file must stay free of browser-only imports: middleware.ts reads it.

const projectToken =
    process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim() ?? "";

const host =
    process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim().replace(/\/+$/, "") ||
    "https://us.i.posthog.com";

const uiHost =
    process.env.NEXT_PUBLIC_POSTHOG_UI_HOST?.trim().replace(/\/+$/, "") ||
    "https://us.posthog.com";

export const POSTHOG_PROJECT_TOKEN: string = projectToken;

/** Where events are sent: PostHog itself, or our reverse proxy once it exists. */
export const POSTHOG_HOST: string = host;

/** The PostHog app, used for toolbar and replay links when POSTHOG_HOST is a proxy. */
export const POSTHOG_UI_HOST: string = uiHost;

/** With no token, nothing is loaded and nothing is sent. */
export const ANALYTICS_ENABLED: boolean = projectToken !== "";

/**
 * Cookie that carries an anonymous id from middleware.ts to the browser, so a
 * sign-in redirect and the visit that follows it count as the same visitor.
 */
export const ANALYTICS_BOOTSTRAP_COOKIE = "hi_analytics_id";

/** Name of the cookie posthog-js keeps its anonymous id in. */
export const POSTHOG_COOKIE = `ph_${projectToken}_posthog`;
