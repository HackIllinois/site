// Product analytics (PostHog). This is for visitor behavior only: what people
// view, click and complete. Do not add events for system health (API errors,
// load failures, performance); that is not what this tool is for here.
//
// Rules for every event:
// - Add it to AnalyticsEvents below. track() refuses names and properties that
//   are not in the list, so the list is the full record of the events we write.
// - Names are snake_case, object first, past tense: "job_opened".
// - Never send what a person typed or chose: no names, emails, essays, field
//   values or file names. Field *names* and counts are fine.
//
// PostHog also records two things by itself, on top of the list:
// - Clicks (autocapture): the clicked element with its text and attributes.
//   This is on for the public pages and off for the pages in
//   SIGNED_IN_PAGES below, because there the text of a clicked option is an
//   answer. Use the events in the list to measure those pages.
// - Click positions and scroll depth (heatmaps), on every page. A position
//   has no text.
//
// One event is not in the list, because the browser cannot send it:
// middleware.ts sends `login_redirected { path }` from the server when it
// sends a signed-out visitor to Google before any page loads.
//
// Analytics must never slow or break a page:
// - posthog-js is not in the page bundle. It loads as a separate file, after
//   the browser is idle. Import only its types here, never its code.
// - Every function in this file is safe to call at any time. It does nothing
//   when analytics is off or failed to load, and it never throws.

import type { LegalTabId } from "@/app/legal/content";
import type { page_slugs } from "@/app/register/general/constants/registration";
import type { PostHog } from "posthog-js";
import {
    ANALYTICS_BOOTSTRAP_COOKIE,
    ANALYTICS_ENABLED,
    POSTHOG_HOST,
    POSTHOG_PROJECT_TOKEN,
    POSTHOG_UI_HOST
} from "./analytics-config";

export type RegistrationStep = (typeof page_slugs)[number];

type NoProps = Record<string, never>;

export type AnalyticsEvents = {
    // ---- Any page ----
    /** A click on an element marked with trackClick(). */
    cta_clicked: { cta_id: CtaId; destination?: string; outbound: boolean };
    /**
     * An element marked with trackSection() reached the middle of the screen,
     * or most of it was on screen. One time for each section on a page view.
     */
    section_viewed: { section: SectionId };
    not_found_viewed: NoProps;
    /** Sign-in on Google did not complete, and the visitor is back on our page. */
    login_failed: { reason: "cancelled" | "provider_error" | "not_completed" };
    /** An API call found the sign-in expired, and the visitor is sent to sign in again. */
    auth_session_expired: NoProps;
    /**
     * A page loaded from a referral link (?ref=<code>, see util/referral.ts).
     * One time for each code in a browser tab. `code` is the code of the
     * link, in the checked form (letters, digits and hyphens). It tells us
     * which link, not who the visitor is.
     */
    referral_link_opened: { code: string };

    // ---- Landing ----
    faq_toggled: { index: number; open: boolean };
    newsletter_submitted: {
        location: "landing" | "rsvp_declined";
        outcome: "success" | "error";
    };

    // ---- Travel ----
    international_rates_opened: { method: "hover" | "click" };
    /**
     * The visitor looked at a state's cap on the map: a click, or a hover of
     * more than half a second. One time for each state on a page view.
     */
    travel_state_viewed: { state: string };

    // ---- Job board ----
    job_search_used: { result_count: number };
    job_opened: { job_id: string; company: string };
    job_apply_clicked: { job_id: string; company: string };
    job_page_changed: { page: number };

    // ---- Legal, judges, mentors ----
    legal_tab_viewed: { tab: LegalTabId };
    staff_card_opened: { page: "judges" | "mentors" };

    // ---- Registration ----
    registration_blocked: { reason: "closed" };
    /** The form is on screen. "submitted" is a return visit after submission. */
    registration_opened: {
        state: "new" | "draft" | "submitted";
        step: RegistrationStep;
    };
    registration_step_viewed: {
        step: RegistrationStep;
        via: "next" | "back" | "stepper" | "edit" | "resume" | "hash";
    };
    /** `fields` holds field names only, never values. */
    registration_validation_failed: {
        step: RegistrationStep;
        fields: string[];
        trigger: "next" | "stepper" | "submit";
    };
    registration_step_completed: {
        step: RegistrationStep;
        /** Time on the step with the tab visible. */
        active_ms: number;
        /** Clicks on Next for this step, the successful one included. */
        attempts: number;
    };
    resume_upload_failed: {
        location: "registration" | "profile_setup" | "rsvp";
        reason: "wrong_type" | "too_large";
    };
    resume_uploaded: {
        location: "registration" | "profile_setup" | "rsvp";
    };
    pro_track_toggled: { checked: boolean };
    registration_submit_attempted: NoProps;
    /** Submit sent the applicant back to an earlier step that is not valid. */
    registration_submit_blocked: { step: RegistrationStep };
    /** Fires one time, when the application is accepted by the API. */
    registration_submitted: {
        pro: boolean;
        /** The applicant started from a saved draft in this visit. */
        resumed: boolean;
        /** First opening of Application Questions to accepted submission, including time away. */
        questions_elapsed_ms?: number;
        /** Time with that step visible across visits in this browser. */
        questions_visible_ms?: number;
    };

    // ---- Pro track challenge ----
    challenge_gate_blocked: { reason: "closed" | "no_application" | "not_pro" };
    challenge_viewed: { complete: boolean; attempts: number };
    challenge_tier_selected: { tier: number };
    challenge_world_downloaded: { tier: number };
    challenge_plan_rejected: { reason: "wrong_type" | "too_large" };
    challenge_plan_submitted: {
        tier: number;
        outcome: "graded" | "passed" | "invalid_plan" | "error";
        /** Attempt number after this upload, when the API reports it. */
        attempt?: number;
    };
    challenge_passed: { tier: number; attempts?: number };

    // ---- RSVP and profile ----
    rsvp_blocked: { reason: "no_decision" | "not_accepted" | "not_found" };
    rsvp_viewed: {
        track: "pro" | "general";
        reimbursement: "offered" | "waitlist" | "none";
    };
    rsvp_decline_clicked: NoProps;
    rsvp_decline_cancelled: NoProps;
    rsvp_declined: NoProps;
    rsvp_accept_started: NoProps;
    rsvp_step_viewed: { step: "decision" | "details" | "travel" | "share" };
    /** `fields` holds field names only, never values. */
    rsvp_validation_failed: { step: "details" | "travel"; fields: string[] };
    rsvp_booking_uploaded: NoProps;
    rsvp_booking_upload_failed: {
        reason: "wrong_type" | "too_large" | "error";
    };
    rsvp_directory_published: { outcome: "success" | "error" };
    profile_setup_viewed: NoProps;
    /** `fields` holds field names only, never values. */
    profile_setup_validation_failed: { fields: string[] };
    rsvp_accepted: NoProps;
    profile_updated: NoProps;
    qr_shown: NoProps;
    avatar_changed: NoProps;
    signed_out: NoProps;
};

/**
 * Ids for trackClick(). Add a line here for a new button or link.
 * The page the click happened on is recorded by PostHog, so an id does not
 * need the page name unless that makes it clearer.
 */
export type CtaId =
    // Navbar and footer, by destination: nav_job_board, footer_legal, ...
    | `nav_${string}`
    | `footer_${string}`
    // Social links, by place and network: social_landing_instagram, ...
    | `social_${string}`
    // Links inside FAQ answers, by destination: faq_link_travel, ...
    | `faq_link_${string}`
    | "landing_register"
    | "landing_saloon_door"
    | "landing_sponsor_contact_email"
    | "home_from_not_found"
    | "home_from_unavailable"
    | "travel_contact_email"
    | "challenge_about_anchor"
    | "challenge_register"
    | "challenge_start"
    | "challenge_gate_finish_application"
    | "challenge_gate_home"
    | "challenge_upload_anchor"
    | "challenge_copy_plan"
    | "challenge_finish_registration"
    | "challenge_next_tier"
    | "registration_pro_track_info"
    | `registration_policy_${string}`
    | "registration_login_retry"
    | "confirmation_challenge"
    | "profile_edit"
    | "rsvp_copy_caption"
    | "rsvp_download_image"
    | "rsvp_download_video"
    | "rsvp_open_linkedin"
    | "rsvp_open_profile"
    | "legal_contact_email";

/** Ids for trackSection(). Add a line here for a new section. */
export type SectionId =
    // Landing
    | "landing_marquee"
    | "landing_saloon_door"
    | "landing_saloon_interior"
    | "landing_stories"
    | "landing_sponsors"
    | "landing_faq"
    | "landing_howdy_note"
    | "landing_socials"
    | "landing_newsletter"
    // Travel
    | "travel_requirements"
    | "travel_map"
    | "travel_policy"
    // HackOutlaws landing
    | "challenge_entrance"
    | "challenge_about"
    | "challenge_benefits"
    | "challenge_admission"
    | "challenge_bar"
    // Saloon Rush description
    | "challenge_how"
    | "challenge_rules"
    | "challenge_submission"
    | "challenge_upload";

// Pages a visitor sees only after sign-in. They show or ask for personal
// answers, so PostHog's own click capture is off on them: a click on a
// drop-down option or a checkbox label would send the chosen answer as the
// element text. NO_REPLAY_CLASS does not prevent that, because MUI draws an
// option list outside the element that has the class.
// A regular expression, tested against the full URL. Add each new page that
// has a form or shows personal data.
const SIGNED_IN_PAGES =
    "/(register|rsvp|profile|profile-setup|challenge)([/?#]|$)";

/** Session replay never records an element with this class, or what is in it. */
export const NO_REPLAY_CLASS = "ph-no-capture";

/**
 * Session replay shows the text in an element with this class as asterisks.
 * Use it where the layout is useful in a replay but the words are personal.
 */
export const MASK_TEXT_CLASS = "ph-mask-text";

// "off": no token, or initAnalytics() was not called (the server).
// "loading": posthog-js is on its way; calls wait in `pending`.
// "ready": calls go to posthog-js. "failed": it did not load; calls are dropped.
let state: "off" | "loading" | "ready" | "failed" = "off";
let client: PostHog | null = null;

/** A call to posthog-js. `at` is set only for a call that had to wait. */
type Action = (posthog: PostHog, at?: Date) => void;

// Calls made before posthog-js is ready. They run in order when it is.
let pending: Action[] = [];
const MAX_PENDING = 200;
// posthog-js sends the first page view just after it starts. Calls that
// waited are sent after this delay, so they come after that page view.
const FLUSH_DELAY_MS = 50;

// See setAnalyticsContext().
const context: Record<string, string | number | boolean> = {};

function isActive(): boolean {
    return state === "loading" || state === "ready";
}

function run(action: Action): void {
    if (client) {
        try {
            action(client);
        } catch {
            // Ignore: a tracking problem must not break the page.
        }
    } else if (state === "loading" && pending.length < MAX_PENDING) {
        pending.push(action);
    }
}

function readCookie(name: string): string | null {
    const prefix = `${name}=`;
    const found = document.cookie
        .split("; ")
        .find(part => part.startsWith(prefix));
    return found ? decodeURIComponent(found.slice(prefix.length)) : null;
}

function flushPending(posthog: PostHog): void {
    client = posthog;
    state = "ready";
    const waiting = pending;
    pending = [];
    // One millisecond apart, so PostHog keeps the order.
    const start = Date.now();
    waiting.forEach((action, index) => {
        try {
            action(posthog, new Date(start + index));
        } catch {
            // Ignore.
        }
    });
}

async function loadPosthog(): Promise<void> {
    try {
        // A separate file, fetched only now. See the note at the top.
        const { default: posthog } = await import("posthog-js");

        // middleware.ts leaves this id when it sends a new visitor to sign
        // in. Starting from it joins that redirect to this visit.
        const bootstrapId = readCookie(ANALYTICS_BOOTSTRAP_COOKIE);
        if (bootstrapId) {
            document.cookie = `${ANALYTICS_BOOTSTRAP_COOKIE}=; path=/; max-age=0`;
        }

        posthog.init(POSTHOG_PROJECT_TOKEN, {
            api_host: POSTHOG_HOST,
            ui_host: POSTHOG_UI_HOST,
            defaults: "2026-08-30",
            person_profiles: "identified_only",
            bootstrap: bootstrapId ? { distinctID: bootstrapId } : undefined,
            // Behavior only: no web vitals, network timing, exception or console capture.
            capture_performance: false,
            capture_exceptions: false,
            enable_recording_console_log: false,
            // Set here, so that a PostHog project setting cannot widen what
            // is collected. The project can still turn autocapture off.
            autocapture: {
                url_ignorelist: [SIGNED_IN_PAGES],
                dom_event_allowlist: ["click"]
            },
            capture_heatmaps: true,
            // A dead click reports the text of any element, on any page.
            capture_dead_clicks: false,
            before_send: event => {
                if (event) {
                    event.properties = { ...context, ...event.properties };
                }
                return event;
            },
            session_recording: {
                maskAllInputs: true,
                // Typed text is hidden by maskAllInputs. This also hides the value
                // shown in a drop-down list (MUI Select) and in its chips.
                maskTextSelector: [
                    `.${MASK_TEXT_CLASS}`,
                    `.${MASK_TEXT_CLASS} *`,
                    ".MuiSelect-select",
                    ".MuiSelect-select *",
                    ".MuiChip-label"
                ].join(", ")
            }
        });

        window.setTimeout(() => flushPending(posthog), FLUSH_DELAY_MS);
    } catch {
        // The file did not load, or posthog-js did not start. The page
        // continues without analytics.
        state = "failed";
        pending = [];
    }
}

/**
 * Starts PostHog. Called one time from instrumentation-client.ts.
 *
 * It returns at once. posthog-js is fetched later, when the browser has
 * nothing else to do, so it does not compete with the page for the first
 * render. Events sent before it is ready wait in a short queue.
 */
export function initAnalytics(): void {
    if (state !== "off" || !ANALYTICS_ENABLED) return;
    if (typeof window === "undefined") return;
    state = "loading";
    try {
        const start = () => void loadPosthog();
        if (typeof window.requestIdleCallback === "function") {
            window.requestIdleCallback(start, { timeout: 2000 });
        } else {
            // Safari has no requestIdleCallback.
            window.setTimeout(start, 200);
        }
    } catch {
        state = "failed";
    }
}

/**
 * Sends one event. Does nothing when analytics is off, and never throws:
 * a tracking problem must not break the page.
 */
export function track<E extends keyof AnalyticsEvents>(
    event: E,
    ...[properties]: AnalyticsEvents[E] extends NoProps
        ? []
        : [AnalyticsEvents[E]]
): void {
    if (!isActive()) return;
    // Copy the context now: an event that waits must keep the values that
    // were true when it happened.
    const sent = { ...context, ...properties };
    run((posthog, at) =>
        posthog.capture(event, sent, at ? { timestamp: at } : undefined)
    );
}

/** Spread on a link or button to record clicks on it: `<a {...trackClick("id")}>`. */
export function trackClick(id: CtaId): { "data-track": CtaId } {
    return { "data-track": id };
}

/** Spread on an element to record the first time a visitor scrolls to it. */
export function trackSection(id: SectionId): { "data-section": SectionId } {
    return { "data-section": id };
}

let identifiedUserId: string | undefined;

/** Scope local measurements to the signed-in account only when analytics is on. */
export function analyticsUserId() {
    return isActive() ? identifiedUserId : undefined;
}

/**
 * Ties the events of this browser to a signed-in user. Pass the Adonix user
 * id only; never an email or a name.
 */
export function identifyUser(
    userId: string,
    traits: { is_staff?: boolean } = {}
): void {
    if (!userId) return;
    identifiedUserId = userId;
    run(posthog => {
        if (posthog.get_distinct_id() === userId) return;
        posthog.identify(userId, traits);
    });
}

/** Reads the user id and roles from an Adonix JWT and calls identifyUser(). */
export function identifyFromJwt(jwt: string): void {
    identifiedUserId = undefined;
    if (!isActive()) return;
    try {
        const payload = jwt.split(".")[1];
        if (!payload) return;
        const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
        const data = JSON.parse(json) as { id?: unknown; roles?: unknown };
        if (typeof data.id !== "string") return;
        const roles = Array.isArray(data.roles) ? data.roles : [];
        identifyUser(data.id, {
            is_staff: roles.includes("STAFF") || roles.includes("ADMIN")
        });
    } catch {
        // Ignore.
    }
}

/** Call on sign-out, so the next person on this browser is a new visitor. */
export function resetUser(): void {
    identifiedUserId = undefined;
    run(posthog => posthog.reset());
}

/**
 * Properties added to every later event, the automatic page-leave event
 * included, until the page is closed or reloaded. Pass `null` to remove one.
 * They are kept in memory only, so they cannot leak into a later visit.
 */
export function setAnalyticsContext(
    values: Record<string, string | number | boolean | null>
): void {
    for (const [key, value] of Object.entries(values)) {
        if (value === null) delete context[key];
        else context[key] = value;
    }
}

/**
 * Measures time with the tab visible. `elapsed()` gives the milliseconds
 * since the last `restart()`, without the time the tab was in the background.
 */
export function createActiveTimer() {
    let total = 0;
    let since: number | null =
        typeof document !== "undefined" && document.hidden ? null : Date.now();

    const onVisibility = () => {
        if (document.hidden) {
            if (since !== null) total += Date.now() - since;
            since = null;
        } else if (since === null) {
            since = Date.now();
        }
    };
    if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", onVisibility);
    }

    return {
        elapsed: () =>
            Math.round(total + (since !== null ? Date.now() - since : 0)),
        restart: () => {
            total = 0;
            since = document.hidden ? null : Date.now();
        },
        stop: () =>
            document.removeEventListener("visibilitychange", onVisibility)
    };
}
