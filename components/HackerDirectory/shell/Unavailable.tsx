"use client";

import { ArrowClockwise, SignIn } from "@phosphor-icons/react";
import { authenticate, getStoredAuthProvider } from "@/util/api";
import { API_BASE_URL } from "@/util/api-config";
import type { ApiError } from "@/util/directory/errors";
import { useDirectory } from "../DirectoryProvider";
import styles from "./Unavailable.module.scss";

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

    return (
        <div className={styles.wrap}>
            <h2 className={styles.title}>
                {error.status === 403
                    ? "You don't have access to the directory"
                    : "We couldn't load the directory"}
            </h2>
            <p>{error.message}</p>
            {error.status !== 403 && (
                <button type="button" className="btn" onClick={() => refresh()}>
                    <ArrowClockwise size={16} />
                    Try again
                </button>
            )}
            {dev && (
                <p className={styles.dev}>
                    Adonix answered {error.status || "nothing"} ({error.code})
                    at <code>{API_BASE_URL}</code>.
                </p>
            )}
        </div>
    );
}
