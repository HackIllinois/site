import { rsvpInitialValues } from "@/util/validation";
import type { RsvpFormValues } from "@/util/types";

// Keeps unfinished answers when the page reloads or the sign-in expires. It
// holds dietary restrictions, so it lives in this tab only (sessionStorage).

export type RsvpDraft = { step: number; values: RsvpFormValues };

const key = (userId: string) => `hackillinois:rsvp:${userId}`;

export function saveRsvpDraft(userId: string, draft: RsvpDraft) {
    try {
        sessionStorage.setItem(key(userId), JSON.stringify(draft));
    } catch {
        // Without storage the form still works, it just does not survive a reload.
    }
}

export function loadRsvpDraft(userId: string): RsvpDraft | null {
    try {
        const draft = JSON.parse(sessionStorage.getItem(key(userId)) ?? "null");
        return draft
            ? {
                  step: Number(draft.step) || 0,
                  values: { ...rsvpInitialValues, ...draft.values }
              }
            : null;
    } catch {
        return null;
    }
}

export function clearRsvpDraft(userId: string) {
    try {
        sessionStorage.removeItem(key(userId));
    } catch {
        // Nothing to clear.
    }
}
