"use client";

import { Info, Trash, Warning } from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";
import { useDirectory } from "@/components/HackerDirectory/DirectoryProvider";
import { deleteMe, saveMe } from "@/util/directory/client";
import { ApiError } from "@/util/directory/errors";
import { missingFields } from "@/util/directory/profile";
import type { DirectoryData, ProfileStatus } from "@/util/directory/types";
import { ProfileView } from "./ProfileView";
import styles from "./yourprofile.module.scss";

/** Deleting removes the profile, photo and teammate links in Adonix, so it sits behind a confirm step. */
function AccountSection() {
    const { refresh } = useDirectory();
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function remove() {
        setBusy(true);
        setError("");
        try {
            await deleteMe();
            setConfirming(false);
            await refresh();
        } catch (e) {
            setError((e as Error).message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className={styles.account} aria-labelledby="account-title">
            <h2 id="account-title" className={styles.accountTitle}>
                Account
            </h2>
            {confirming ? (
                <div
                    className={styles.confirm}
                    role="alertdialog"
                    aria-labelledby="confirm-title"
                    aria-describedby="confirm-body"
                >
                    <div className={styles.confirmHead}>
                        <Warning size={18} weight="fill" />
                        <strong id="confirm-title">
                            Delete your directory profile?
                        </strong>
                    </div>
                    <p id="confirm-body">
                        This removes your profile, your photo and your teammate
                        links. Other hackers won’t see you anymore. You can make
                        a new profile later, but you’ll start from scratch.
                    </p>
                    <div className={styles.confirmButtons}>
                        <button
                            type="button"
                            className={`btn ${styles.danger}`}
                            disabled={busy}
                            onClick={remove}
                        >
                            {busy ? "Deleting" : "Delete profile"}
                        </button>
                        <button
                            type="button"
                            className="btn"
                            disabled={busy}
                            onClick={() => setConfirming(false)}
                            autoFocus
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            ) : (
                <div className={styles.accountRow}>
                    <p>
                        Delete your directory profile, photo and teammate links.
                        Your HackIllinois registration isn’t affected.
                    </p>
                    <button
                        type="button"
                        className="btn"
                        onClick={() => setConfirming(true)}
                    >
                        <Trash size={16} />
                        Delete directory profile
                    </button>
                </div>
            )}
            {error && (
                <div className={styles.error} role="alert">
                    {error}
                </div>
            )}
        </section>
    );
}

export function YourProfile({ data }: { data: DirectoryData }) {
    const { refresh } = useDirectory();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const { me } = data;
    const missing = missingFields(me.profile);

    async function setStatus(status: Exclude<ProfileStatus, "none">) {
        setBusy(true);
        setError("");
        try {
            await saveMe({ status });
            await refresh();
        } catch (e) {
            if (e instanceof ApiError && e.missing.length)
                setError(
                    `Before you can publish, add ${e.missing.join(", ")}.`
                );
            else setError((e as Error).message);
        } finally {
            setBusy(false);
        }
    }

    const draftBanner =
        me.status === "draft" &&
        (missing.length > 0 ? (
            <div className={`banner ${styles.banner}`}>
                <Info size={18} weight="fill" />
                <div className="banner-body">
                    Almost there. Before you can publish, your profile still
                    needs {missing.join(", ")}.{" "}
                    <Link href="/directory/profile/edit" className="btn-link">
                        Finish your profile
                    </Link>
                </div>
            </div>
        ) : (
            <div className={`banner ${styles.banner}`}>
                <Info size={18} weight="fill" />
                <div className="banner-body">
                    Your profile is currently saved as a draft. Publish your
                    profile to make it visible in the Hacker Directory and start
                    connecting with other hackers!
                </div>
                <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={busy}
                    onClick={() => setStatus("published")}
                >
                    Publish
                </button>
            </div>
        ));

    return (
        <div className={styles.page}>
            <ProfileView
                profile={me.profile}
                relation="self"
                school={me.school}
                education={me.education}
                top={
                    <>
                        {draftBanner}
                        {error && <div className={styles.error}>{error}</div>}
                    </>
                }
                actions={
                    <>
                        <Link
                            href="/directory/profile/edit"
                            className="btn btn-primary"
                        >
                            Edit Profile
                        </Link>
                        {me.status === "published" && (
                            <button
                                type="button"
                                className="btn"
                                disabled={busy}
                                onClick={() => setStatus("draft")}
                            >
                                Unpublish
                            </button>
                        )}
                    </>
                }
            />
            <AccountSection />
        </div>
    );
}
