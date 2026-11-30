// The resume lives in S3 under the user's id, but the draft API does not
// record that one was uploaded. Remember the upload in this browser, keyed by
// the same user id as the S3 object, so reopening the tab does not ask again.

const key = (userId: string) => `hackillinois:resume:${userId}`;

export function rememberResume(userId: string, fileName: string) {
    try {
        localStorage.setItem(key(userId), fileName);
    } catch (error) {
        console.warn("[resume] Could not remember the upload:", error);
    }
}

/** The file name of the resume this applicant uploaded here, if any. */
export function recallResume(userId: string): string | null {
    try {
        return localStorage.getItem(key(userId));
    } catch {
        return null;
    }
}
