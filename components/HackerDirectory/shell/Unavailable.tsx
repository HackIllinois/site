"use client";

import {
    ArrowClockwise,
    LockSimple,
    SignIn,
    WarningCircle,
    type Icon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { authenticate, getStoredAuthProvider } from "@/util/api";
import { API_BASE_URL } from "@/util/api-config";
import type { ApiError } from "@/util/directory/errors";
import { useDirectory } from "../DirectoryProvider";
import styles from "./Unavailable.module.scss";

const SUPPORT_EMAIL = "contact@hackillinois.org";

function State({
    icon: IconComponent,
    title,
    children,
    action
}: {
    icon: Icon;
    title: string;
    children: ReactNode;
    action?: ReactNode;
}) {
    return (
        <div className={styles.wrap}>
            <div className={styles.card}>
                <span className={styles.icon} aria-hidden>
                    <IconComponent size={24} />
                </span>
                <h2 className={styles.title}>{title}</h2>
                <div className={styles.body}>{children}</div>
                {action}
            </div>
        </div>
    );
}

/** Shown in place of a page when Adonix can't be read: signed out, no access, or unreachable. */
export function Unavailable({ error }: { error: ApiError }) {
    const { refresh } = useDirectory();
    const dev = process.env.NODE_ENV !== "production";
    const devNote = dev && (
        <p className={styles.dev}>
            Adonix answered {error.status || "nothing"} ({error.code}) at{" "}
            <code>{API_BASE_URL}</code>.
        </p>
    );

    if (
        error.signedOut ||
        error.code === "NoToken" ||
        error.code === "TokenInvalid"
    ) {
        return (
            <State
                icon={SignIn}
                title="Sign in to use the directory"
                action={
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => authenticate(getStoredAuthProvider())}
                    >
                        <SignIn size={18} />
                        Sign in
                    </button>
                }
            >
                Use your HackIllinois account. You&apos;ll come straight back
                here.
            </State>
        );
    }

    if (error.status === 403) {
        return (
            <State icon={LockSimple} title="You don't have access to this page">
                If you think it&apos;s a mistake, contact support at{" "}
                <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
                {devNote}
            </State>
        );
    }

    return (
        <State
            icon={WarningCircle}
            title="We couldn't load the directory"
            action={
                <button type="button" className="btn" onClick={() => refresh()}>
                    <ArrowClockwise size={16} />
                    Try again
                </button>
            }
        >
            {error.message}
            {devNote}
        </State>
    );
}
