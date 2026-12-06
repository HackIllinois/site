"use client";

import { ArrowClockwise, SignIn } from "@phosphor-icons/react";
import { authenticate, getStoredAuthProvider } from "@/util/api";
import { API_BASE_URL } from "@/util/api-config";
import type { ApiError } from "@/util/directory/errors";
import { useDirectory } from "../DirectoryProvider";
import styles from "./Unavailable.module.scss";

const SUPPORT_EMAIL = "contact@hackillinois.org";

/** Shown in place of a page when Adonix can't be read: signed out, no access, or unreachable. */
export function Unavailable({ error }: { error: ApiError }) {
    const { refresh } = useDirectory();
    const dev = process.env.NODE_ENV !== "production";

    if (
        error.signedOut ||
        error.code === "NoToken" ||
        error.code === "TokenInvalid"
    ) {
        return (
            <div className={styles.wrap}>
                <h2 className={styles.title}>Sign in to use the directory</h2>
                <p>
                    The directory uses your HackIllinois account. Sign in and
                    you&apos;ll come straight back here.
                </p>
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => authenticate(getStoredAuthProvider())}
                >
                    <SignIn size={18} />
                    Sign in
                </button>
            </div>
        );
    }

    if (error.status === 403) {
        return (
            <div className={styles.wrap}>
                <h2 className={styles.title}>
                    You don&apos;t have access to this page
                </h2>
                <p>
                    If you think it&apos;s a mistake, contact support at{" "}
                    <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
                </p>
                {dev && (
                    <p className={styles.dev}>
                        Adonix answered {error.status} ({error.code}) at{" "}
                        <code>{API_BASE_URL}</code>.
                    </p>
                )}
            </div>
        );
    }

    return (
        <div className={styles.wrap}>
            <h2 className={styles.title}>
                We couldn&apos;t load the directory
            </h2>
            <p>{error.message}</p>
            <button type="button" className="btn" onClick={() => refresh()}>
                <ArrowClockwise size={16} />
                Try again
            </button>
            {dev && (
                <p className={styles.dev}>
                    Adonix answered {error.status || "nothing"} ({error.code})
                    at <code>{API_BASE_URL}</code>.
                </p>
            )}
        </div>
    );
}
