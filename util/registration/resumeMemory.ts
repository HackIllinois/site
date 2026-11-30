// The resume lives in S3 under the user's id, but the draft API does not
// record that one was uploaded. Remember the upload in this browser, per
// applicant email, so reopening the tab does not ask for it again.

const key = (email: string) =>
    `hackillinois:resume:${email.trim().toLowerCase()}`;

export function rememberResume(email: string, fileName: string) {
    try {
        localStorage.setItem(key(email), fileName);
    } catch (error) {
        console.warn("[resume] Could not remember the upload:", error);
    }
}

/** The file name of the resume this applicant uploaded here, if any. */
export function recallResume(email: string): string | null {
    try {
        return localStorage.getItem(key(email));
    } catch {
        return null;
    }
}
