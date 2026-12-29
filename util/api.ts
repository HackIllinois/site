import { identifyFromJwt, track } from "./analytics";
import { API_BASE_URL } from "./api-config";
import { APIError } from "./error";
import { handleError } from "./helpers";
import {
    REFERRAL_PARAM,
    captureReferralCode,
    clearReferralCode,
    pendingReferralCode
} from "./referral";
import {
    AcceptAdmissionRSVPRequest,
    AttendeeProfile,
    ChallengeResponse,
    ChallengeStatus,
    ChallengeTier,
    DevLoginRequest,
    DevLoginResponse,
    DevUsersResponse,
    DirectorySignup,
    MethodType,
    RegistrationApplicationDraftBody,
    RegistrationApplicationSubmitted,
    RSVPInfo,
    EventType,
    MentorProfile,
    JudgeProfile,
    JobPosting,
    TravelBooking,
    TravelBookingRequest,
    UserInfo
} from "./types";

export const isAuthenticated = async (): Promise<boolean> => {
    return (await getAuthToken()) !== null;
};

export async function getAuthToken(): Promise<string | null> {
    const response = await fetch(API_BASE_URL + "/auth/token", {
        mode: "cors",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            Origin: "www.hackillinois.org"
        }
    });
    if (response.ok) {
        const data = await response.json();
        if (typeof data.jwt === "string") identifyFromJwt(data.jwt);
        return data.jwt;
    }
    return null;
}

export type AuthProvider = "github" | "google";

const AUTH_PROVIDER_KEY = "authProvider";

function isAuthProvider(value: string | null): value is AuthProvider {
    return value === "github" || value === "google";
}

export function getStoredAuthProvider(): AuthProvider {
    const stored =
        typeof window !== "undefined"
            ? sessionStorage.getItem(AUTH_PROVIDER_KEY)
            : null;
    return isAuthProvider(stored) ? stored : "google";
}

export function authenticate(provider: AuthProvider = "google"): void {
    if (typeof window !== "undefined") {
        sessionStorage.setItem(AUTH_PROVIDER_KEY, provider);

        // The callback URL has no query string, so keep a referral code in
        // the cookie and put it back on the URL.
        const referralCode = captureReferralCode();
        const callbackUrl =
            `${window.location.origin}${window.location.pathname}` +
            (referralCode ? `?${REFERRAL_PARAM}=${referralCode}` : "");

        const authUrl = `${API_BASE_URL}/auth/login/${provider}/?redirect=${encodeURIComponent(callbackUrl)}`;
        window.location.replace(authUrl);
    }
}

// If status is good, returns response. If status is bad, throws the error response.
// Should handle errors with handleError.
// Make sure if something like "NotFound" is expected to handle it explicitly and not pass to handleError.
export async function requestv2(
    method: MethodType,
    endpoint: string,
    body?: unknown
) {
    const response = await fetch(API_BASE_URL + endpoint, {
        method,
        mode: "cors",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            Origin: "www.hackillinois.org"
        },
        body: JSON.stringify(body)
    });

    const responseJSON = await response.json();

    if (
        responseJSON.error === "TokenInvalid" ||
        responseJSON.error == "TokenExpired" ||
        responseJSON.error == "NoToken"
    ) {
        // "NoToken" is a visitor who never signed in, not an expired sign-in.
        if (responseJSON.error !== "NoToken") track("auth_session_expired");
        sessionStorage.removeItem("token");
        authenticate(getStoredAuthProvider());
        throw responseJSON;
    }

    if (!response.ok) {
        throw responseJSON;
    }

    return responseJSON;
}

// The answer for a code is final, so one request for each page load is enough.
let referralClaimStarted = false;

/**
 * Tells Adonix that the signed-in visitor came through a referral link, if
 * they did (see util/referral.ts). Call it when the visitor is signed in.
 *
 * It never throws and never sends the visitor to sign in: a referral must not
 * get in the way of registration. It does not use requestv2 for that reason.
 */
export async function claimPendingReferral(): Promise<void> {
    if (referralClaimStarted) return;
    const code = pendingReferralCode();
    if (!code) return;
    referralClaimStarted = true;
    try {
        const response = await fetch(API_BASE_URL + "/referral/claim/", {
            method: "POST",
            mode: "cors",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code })
        });
        // Adonix answered for this code (it keeps the first claim only, and
        // ignores a code that is unknown or off), so there is nothing to send
        // again. On an error, the cookie stays for the next visit.
        if (response.ok) clearReferralCode();
    } catch {
        // Ignore: the cookie stays for the next visit.
    }
}

export async function loadChallengeStatus(): Promise<ChallengeStatus> {
    return await requestv2("GET", "/registration/challenge/");
}

export async function downloadChallengeWorld(
    tier: ChallengeTier
): Promise<void> {
    const response = await fetch(
        API_BASE_URL + `/registration/challenge/world/${tier}/`,
        {
            method: "GET",
            mode: "cors",
            credentials: "include"
        }
    );
    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw (
            body ?? {
                error: "DownloadFailed",
                message: "Couldn't download your floor plan."
            }
        );
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `world-tier-${tier}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export async function submitChallenge(
    tier: ChallengeTier,
    file: File
): Promise<ChallengeResponse> {
    const form = new FormData();
    form.append("solution", file);

    const response = await fetch(
        API_BASE_URL + `/registration/challenge/${tier}/`,
        {
            method: "POST",
            mode: "cors",
            credentials: "include",
            body: form
        }
    );

    const responseJSON = await response.json().catch(() => ({
        error: "UnknownError",
        message: `The server responded with ${response.status}.`
    }));

    if (
        responseJSON.error === "TokenInvalid" ||
        responseJSON.error == "TokenExpired" ||
        responseJSON.error == "NoToken"
    ) {
        if (responseJSON.error !== "NoToken") track("auth_session_expired");
        sessionStorage.removeItem("token");
        authenticate(getStoredAuthProvider());
        throw responseJSON;
    }

    return { status: response.status, body: responseJSON };
}

// Throws an APIError without an alert; each caller shows its own message.
export async function subscribe(
    listName: string,
    emailAddress: string
): Promise<string> {
    return await requestv2("POST", "/newsletter/subscribe/", {
        listName,
        emailAddress
    }).catch(body => {
        throw new APIError(body);
    });
}

export async function saveDraft(data: RegistrationApplicationDraftBody) {
    return await requestv2("PUT", "/registration/draft", data);
}

export async function loadDraft() {
    return (await requestv2(
        "GET",
        "/registration/draft"
    )) as RegistrationApplicationDraftBody & {
        userId: string;
    };
}

export async function submitDraft(
    body: RegistrationApplicationDraftBody
): Promise<RegistrationApplicationSubmitted> {
    return await requestv2("POST", "/registration/submit", body);
}

export async function loadSubmission(): Promise<RegistrationApplicationSubmitted> {
    return await requestv2("GET", "/registration");
}

export async function loadProfile(): Promise<AttendeeProfile> {
    return await requestv2("GET", "/profile");
}

export async function updateProfile(
    body: Partial<AcceptAdmissionRSVPRequest>
): Promise<AttendeeProfile> {
    return await requestv2("PUT", "/profile", body);
}

export async function loadAdmissionRSVP(): Promise<RSVPInfo> {
    return await requestv2("GET", "/admission/rsvp/");
}

export async function declineAdmissionRSVP(): Promise<void> {
    return await requestv2("PUT", "/admission/decline/");
}

export async function acceptAdmissionRSVP(
    body: AcceptAdmissionRSVPRequest
): Promise<RSVPInfo> {
    return await requestv2("PUT", "/admission/accept/", body);
}

/** Whether this hacker can use the hacker directory. False on any error. */
export async function canUseDirectory(): Promise<boolean> {
    try {
        const { allowed } = await requestv2("GET", "/directory/access/");
        return allowed === true;
    } catch {
        return false;
    }
}

/** Creates (or updates) the hacker's directory profile and publishes it. */
export async function publishDirectoryProfile(
    profile: DirectorySignup
): Promise<void> {
    await requestv2("PATCH", "/directory/me/", {
        profile,
        status: "published"
    });
}

/** The hacker's bookings whose file reached storage. */
export async function loadTravelBookings(): Promise<TravelBooking[]> {
    const { submissions } = await requestv2("GET", "/reimbursement/receipts/");
    return (submissions as TravelBooking[]).filter(
        booking => booking.uploadCompletedAt
    );
}

export async function deleteTravelBooking(id: string): Promise<void> {
    await requestv2("DELETE", `/reimbursement/receipts/${id}/`);
}

/** Registers a booking, sends its file to storage and confirms the upload. */
export async function uploadTravelBooking(
    file: File,
    details: TravelBookingRequest
): Promise<TravelBooking> {
    const { id, url, fields } = await requestv2(
        "POST",
        "/reimbursement/receipts/",
        details
    );
    try {
        const form = new FormData();
        for (const key in fields) form.append(key, fields[key]);
        // S3 ignores every field after the file, so the file goes last.
        form.append("file", file, file.name);
        const response = await fetch(url, { method: "POST", body: form });
        if (!response.ok) throw new Error("The file could not be uploaded.");
        return await requestv2(
            "POST",
            `/reimbursement/receipts/${id}/complete/`
        );
    } catch (error) {
        // Do not leave a booking without a file in the staff's review list.
        await deleteTravelBooking(id).catch(() => undefined);
        throw error;
    }
}

export async function uploadFile(file: File): Promise<unknown> {
    const { url, fields } = await requestv2("GET", "/resume/upload");
    const data = new FormData();
    for (const key in fields) {
        data.append(key, fields[key]);
    }
    data.append("file", file, file.name);
    const res = await fetch(url, { method: "POST", body: data });

    if (!res.ok) {
        const errorBody = await res.text();
        handleError({
            message: errorBody,
            status: res.status,
            type: "upload_error"
        });
    }
    return res;
}

export async function registrationAlive(): Promise<boolean> {
    const response = (await requestv2(
        "GET",
        "/registration/status/"
    )) satisfies { alive: boolean };
    return response.alive;
}

export async function postAuthRefresh(): Promise<void> {
    await requestv2("POST", "/auth/refresh", {});
}

export async function webSignOutUser(): Promise<void> {
    await requestv2("POST", "/auth/logout", {});
}

export async function getEvents(): Promise<EventType[]> {
    const res = await requestv2("GET", "/event").catch(handleError);
    return res.events as EventType[];
}

export async function loadQRCode(): Promise<{
    userId: string;
    qrInfo: string;
}> {
    return await requestv2("GET", "/user/qr/");
}

export async function getMentors(): Promise<MentorProfile[]> {
    const res = await requestv2("GET", "/mentor/info/").catch(handleError);
    return res as MentorProfile[];
}

export async function getJudges(): Promise<JudgeProfile[]> {
    const res = await requestv2("GET", "/judge/info/").catch(handleError);
    return res as JudgeProfile[];
}

export async function getUserInfo(): Promise<UserInfo> {
    return await requestv2("GET", "/user");
}

async function requestDevApi<T>(
    method: "GET" | "POST",
    endpoint: string,
    body?: unknown
): Promise<T> {
    const response = await fetch(API_BASE_URL + endpoint, {
        method,
        mode: "cors",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            Origin: "www.hackillinois.org"
        },
        body: body === undefined ? undefined : JSON.stringify(body)
    });

    const responseBody = await response.json().catch(() => ({}));
    if (!response.ok) {
        const message =
            responseBody.message ||
            responseBody.error ||
            `Request failed with status ${response.status}`;
        throw new Error(message);
    }

    return responseBody as T;
}

export async function getDevUsers(): Promise<DevUsersResponse> {
    return requestDevApi("GET", "/dev/users/");
}

/**
 * Local-only login. Prefer Adonix `POST /dev/login/` (adonix#382). If that route
 * is missing, fall back to main's `POST /dev/seed/fresh-user/` +
 * `GET /auth/dev/login/:userId/` so local test-user pills work either way.
 * Prod/preview builds never call this — they use GitHub/Google OAuth.
 */
export async function devLogin(
    body: DevLoginRequest = {}
): Promise<DevLoginResponse | { success: boolean; userId: string }> {
    const postResponse = await fetch(`${API_BASE_URL}/dev/login/`, {
        method: "POST",
        mode: "cors",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });
    const postBody = await postResponse.json().catch(() => ({}));
    if (postResponse.ok) {
        return postBody as DevLoginResponse;
    }

    const errorCode =
        typeof postBody === "object" && postBody && "error" in postBody
            ? String((postBody as { error?: string }).error)
            : "";
    const message =
        (typeof postBody === "object" &&
            postBody &&
            "message" in postBody &&
            String((postBody as { message?: string }).message)) ||
        errorCode ||
        `Request failed with status ${postResponse.status}`;

    if (errorCode === "UserNotFound" || errorCode === "NotFound") {
        throw new Error(message);
    }
    if (postResponse.status !== 404 && postResponse.status !== 405) {
        throw new Error(message);
    }

    let userId = body.userId;
    if (!userId) {
        const seeded = await requestDevApi<{
            users: Array<{ user: UserInfo }>;
        }>("POST", "/dev/seed/fresh-user/", { count: 1 });
        userId = seeded.users[0]?.user?.userId;
        if (!userId) {
            throw new Error("Failed to seed a fresh local test user.");
        }
    }

    // Sets the HTTP-only jwt cookie (do not use requestv2 — it may force OAuth).
    return requestDevApi(
        "GET",
        `/auth/dev/login/${encodeURIComponent(userId)}/`
    );
}

export async function getJobPostings(): Promise<JobPosting[]> {
    const response = await fetch(API_BASE_URL + "/job/", {
        cache: "no-store",
        signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error("Could not load job postings");
    return response.json();
}
