import type { ApiErrorBody } from "./types";

const NO_ACCESS =
    "You don't have access to this page. If you think it's a mistake, contact support.";

/** Adonix error codes, written the way a hacker should read them. Anything else falls back to Adonix's own message. */
const MESSAGES: Record<string, string> = {
    NoToken: "You're signed out. Sign in to use the directory.",
    TokenInvalid: "Your session isn't valid anymore. Sign in again.",
    TokenExpired: "Your session expired. Sign in again.",
    SignedOut: "You're signed out. Sign in to use the directory.",
    Forbidden: NO_ACCESS,
    NotAdmitted: NO_ACCESS,
    DirectoryClosed:
        "The directory isn't open yet, so you can't add teammates.",
    CannotAddSelf: "You can't add yourself as a teammate.",
    HackerNotFound:
        "We couldn't find that hacker. They may have unpublished their profile.",
    TeamFull: "Your team is full. Remove a teammate to add someone else.",
    HeadshotNotUploaded: "Your photo didn't finish uploading. Try again.",
    IncompleteProfile: "Fill in the missing fields before publishing.",
    NotFound: "You don't have a directory profile yet.",
    BadRequest:
        "Some of that didn't look right. Check your answers and try again.",
    AdonixUnreachable:
        "We couldn't reach the HackIllinois API. Try again in a moment."
};

export function readableMessage(
    body: Partial<ApiErrorBody> | null | undefined,
    status?: number
): string {
    if (body?.error && MESSAGES[body.error]) return MESSAGES[body.error];
    if (body?.message) return body.message;
    if (status && status >= 500)
        return "Something went wrong on our side. Try again in a moment.";
    return "Something went wrong. Try again.";
}

/** Thrown by both the server and browser clients, so callers can read the status, code and `missing`. */
export class ApiError extends Error {
    readonly status: number;
    readonly code: string;
    readonly missing: string[];

    constructor(
        status: number,
        body: Partial<ApiErrorBody> | null | undefined
    ) {
        super(readableMessage(body, status));
        this.name = "ApiError";
        this.status = status;
        this.code = body?.error ?? "Unknown";
        this.missing = Array.isArray(body?.missing) ? body.missing : [];
    }

    /** No token, or a token Adonix won't accept. Signing in again fixes it. */
    get signedOut() {
        return (
            this.status === 401 ||
            this.code === "TokenExpired" ||
            this.code === "SignedOut"
        );
    }
}
