"use client";

import { FORCE_REGISTRATION_CLOSED } from "@/app/register/constants";
import GithubAuthPage from "@/app/register/general/formPages/GithubAuthPage";
import { useRegistrationAuth } from "@/hooks/use-registration-auth";
import { CtaId, track, trackClick } from "@/util/analytics";
import Link from "next/link";
import { ReactNode, useEffect } from "react";
import styles from "./Saloon.module.scss";

/** A spinning poker chip, used while the saloon loads. */
export function SaloonLoading({ text = "Shuffling the deck…" }) {
    return (
        <main className={styles.page}>
            <div className={styles.center} role="status">
                <svg
                    className={styles.spinChip}
                    viewBox="0 0 100 100"
                    aria-hidden="true"
                >
                    <circle cx="50" cy="50" r="48" fill="#1e6a4e" />
                    <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#fbf1dc"
                        strokeWidth="10"
                        strokeDasharray="14 19"
                    />
                    <circle
                        cx="50"
                        cy="50"
                        r="28"
                        fill="#1e6a4e"
                        stroke="#fbf1dc"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                    />
                </svg>
                <p className={styles.loadingText}>{text}</p>
            </div>
        </main>
    );
}

/** A parchment notice in the middle of the saloon, for dead ends like "not on the Pro track". */
export function SaloonNotice({
    heading,
    sub,
    children,
    actionHref,
    actionText,
    actionTrack
}: {
    heading: string;
    sub?: string;
    children: ReactNode;
    actionHref?: string;
    actionText?: string;
    /** Analytics id for a click on the action link. */
    actionTrack?: CtaId;
}) {
    return (
        <main className={styles.page}>
            <div className={styles.center}>
                <div className={styles.gateCard}>
                    {sub && <p className={styles.posterSub}>{sub}</p>}
                    <h1 className={styles.posterHeading}>{heading}</h1>
                    <hr className={styles.posterRule} />
                    <div className={styles.posterNote}>{children}</div>
                    {actionHref && actionText && (
                        <div
                            className={styles.btnRow}
                            style={{ justifyContent: "center" }}
                        >
                            <Link
                                href={actionHref}
                                className={styles.btnBrass}
                                {...(actionTrack
                                    ? trackClick(actionTrack)
                                    : {})}
                            >
                                {actionText}
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}

/**
 * Only lets signed-in applicants who submitted a Pro-track application through.
 * Redirects to /registration-closed when registration is closed.
 */
export default function ChallengeGate({ children }: { children: ReactNode }) {
    const registrationAuth = useRegistrationAuth({
        isClosed: FORCE_REGISTRATION_CLOSED,
        isProtected: !FORCE_REGISTRATION_CLOSED,
        shouldLoadSubmission: true
    });

    // Which dead-end notice is on screen, if any. Same order as the checks below.
    const blockedReason =
        registrationAuth.loadError ||
        registrationAuth.isLoading ||
        !registrationAuth.authenticated
            ? null
            : !registrationAuth.submission
              ? "no_application"
              : !registrationAuth.submission.pro
                ? "not_pro"
                : null;
    useEffect(() => {
        if (blockedReason) {
            track("challenge_gate_blocked", { reason: blockedReason });
        }
    }, [blockedReason]);

    if (registrationAuth.loadError) {
        return (
            <SaloonNotice heading="Couldn’t load your application">
                <button onClick={() => window.location.reload()}>
                    Try again
                </button>
            </SaloonNotice>
        );
    }
    if (registrationAuth.isLoading) {
        return <SaloonLoading />;
    }

    if (!registrationAuth.authenticated) {
        return <GithubAuthPage />;
    }

    if (!registrationAuth.submission) {
        return (
            <SaloonNotice
                sub="Hold your horses"
                heading="Not so fast"
                actionHref="/register/general"
                actionText="Finish your application"
                actionTrack="challenge_gate_finish_application"
            >
                Submit your HackIllinois application with the Pro Level box
                ticked, then come back to take on Saloon Rush.
            </SaloonNotice>
        );
    }

    if (!registrationAuth.submission.pro) {
        return (
            <SaloonNotice
                sub="Members only"
                heading="Pro Level only"
                actionHref="/"
                actionText="Back to town"
                actionTrack="challenge_gate_home"
            >
                Saloon Rush is the HackOutlaws Pro Level challenge. Your
                application wasn’t submitted for Pro Level, so there’s no seat
                at this table for you this time.
            </SaloonNotice>
        );
    }

    return <>{children}</>;
}
