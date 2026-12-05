"use client";

import { X } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import { ProfileView } from "@/components/HackerDirectory/profile/ProfileView";
import type { Hacker } from "@/util/directory/types";
import styles from "./directory.module.scss";

/** A native dialog gives us focus trapping, Escape and the top layer. Closing returns to the same search. */
export function ProfileModal({
    hacker,
    onClose
}: {
    hacker: Hacker | null;
    onClose: () => void;
}) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (hacker && !dialog.open) dialog.showModal();
        if (!hacker && dialog.open) dialog.close();
    }, [hacker]);

    return (
        <dialog
            ref={ref}
            className={styles.modal}
            aria-label={hacker ? `${hacker.name}'s profile` : "Profile"}
            onCancel={e => {
                e.preventDefault();
                onClose();
            }}
            onClick={e => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            {hacker && (
                <div className={styles.modalInner}>
                    <button
                        type="button"
                        className={styles.modalClose}
                        aria-label="Close"
                        onClick={onClose}
                    >
                        <X size={22} />
                    </button>
                    <ProfileView
                        profile={hacker}
                        relation={hacker.relation}
                        school={hacker.school}
                        education={hacker.education}
                        inModal
                    />
                </div>
            )}
        </dialog>
    );
}
