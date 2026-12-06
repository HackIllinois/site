import { ApiError } from "./errors";
import { HEADSHOT_MAX_BYTES, HEADSHOT_TYPES } from "./constants";
import { API_BASE_URL } from "@/util/api-config";
import type {
    DirectoryData,
    Hacker,
    HeadshotUpload,
    Me,
    MeUpdate,
    Profile,
    ProfileStatus
} from "./types";
import { toProfileUpdate } from "./profile";

/**
 * The directory's only door to Adonix. Like util/api.ts, it calls Adonix straight from the browser
 * with credentials included, so the sign-in cookie Adonix set goes along. Unlike requestv2 it never
 * redirects: a signed-out or forbidden answer becomes an ApiError the page renders as a state.
 */
async function send<T = Me>(
    path: string,
    method: string,
    body?: unknown
): Promise<T> {
    let res: Response;
    try {
        res = await fetch(API_BASE_URL + path, {
            method,
            mode: "cors",
            credentials: "include",
            headers:
                body === undefined
                    ? undefined
                    : { "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
            cache: "no-store"
        });
    } catch {
        throw new ApiError(0, {
            error: "Offline",
            message:
                "We couldn't reach the server. Check your connection and try again."
        });
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(res.status, data);
    return data as T;
}

/** Whether to show the Directory tab. Signed out, not admitted, or Adonix unreachable all mean no. */
export async function canUseDirectory(): Promise<boolean> {
    try {
        const { allowed } = await send<{ allowed: boolean }>(
            "/directory/access/",
            "GET"
        );
        return allowed === true;
    } catch {
        return false;
    }
}

/** Everything the directory and profile pages render from. */
export async function getDirectory(): Promise<DirectoryData> {
    const [list, me] = await Promise.all([
        send<{ open: boolean; hackers: Hacker[] }>("/directory/", "GET"),
        send<Me>("/directory/me/", "GET")
    ]);
    return { open: list.open, hackers: list.hackers, me };
}

/** Saves the form. The profile is converted to Adonix's update shape, so no headshot data is ever sent. */
export const saveMe = (input: {
    profile?: Profile;
    status?: Exclude<ProfileStatus, "none">;
}) => {
    const body: MeUpdate = {};
    if (input.profile) body.profile = toProfileUpdate(input.profile);
    if (input.status) body.status = input.status;
    return send("/directory/me/", "PATCH", body);
};
export const deleteMe = () =>
    send<{ success: true }>("/directory/me/", "DELETE");
export const removeHeadshot = () => send("/directory/me/headshot/", "DELETE");

/** Returns a reason the file can't be a headshot, or null if it can. */
export function checkHeadshot(file: File): string | null {
    if (!(HEADSHOT_TYPES as readonly string[]).includes(file.type))
        return "That needs to be a PNG, JPG or WebP image.";
    if (file.size > HEADSHOT_MAX_BYTES)
        return "That image is over 5 MB. Try a smaller one.";
    return null;
}

/** Presigned POST straight to S3, then confirm with Adonix. Resolves to the updated Me. */
export async function uploadHeadshot(file: File): Promise<Me> {
    const problem = checkHeadshot(file);
    if (problem)
        throw new ApiError(400, { error: "BadFile", message: problem });

    const { url, fields } = await send<HeadshotUpload>(
        `/directory/me/headshot/upload/?contentType=${encodeURIComponent(file.type)}`,
        "GET"
    );

    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.append(key, value);
    form.append("file", file); // S3 ignores every field after the file, so it goes last

    let res: Response;
    try {
        res = await fetch(url, { method: "POST", body: form });
    } catch {
        throw new ApiError(0, {
            error: "UploadFailed",
            message:
                "The upload didn't go through. Check your connection and try again."
        });
    }
    if (!res.ok) {
        const tooLarge = (await res.text().catch(() => "")).includes(
            "EntityTooLarge"
        );
        throw new ApiError(res.status, {
            error: "UploadFailed",
            message: tooLarge
                ? "That image is over 5 MB. Try a smaller one."
                : "The upload didn't go through. Try again."
        });
    }

    return send("/directory/me/headshot/", "PUT");
}
