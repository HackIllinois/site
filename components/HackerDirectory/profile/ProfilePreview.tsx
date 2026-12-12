"use client";

import { X } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { ProfileView } from "@/components/HackerDirectory/profile/ProfileView";
import { Headshot } from "@/components/HackerDirectory/ui/Headshot";
import { TeamBadge } from "@/components/HackerDirectory/ui/TeamBadge";
import { schoolingLine } from "@/util/directory/profile";
import type { Profile } from "@/util/directory/types";
import modal from "@/components/HackerDirectory/directory/directory.module.scss";
import styles from "./preview.module.scss";

/** The card you'll appear as, live as you type, with a full preview behind the button. */
export function ProfilePreview({
    profile,
    school = null,
    education = null
}: {
    profile: Profile;
    school?: string | null;
    education?: string | null;
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        if (open) ref.current?.showModal();
        else ref.current?.close();
    }, [open]);

    return (
        <aside className={styles.preview}>
            <div className={styles.previewCard}>
                <div className={styles.previewPhoto}>
                    <Headshot
                        src={profile.headshot}
                        name={profile.name || "?"}
                    />
                    <span className={styles.previewBadge}>
                        <TeamBadge
                            lookingForTeam={profile.lookingForTeam}
                            seeking={profile.seeking}
                            relation="self"
                        />
                    </span>
                </div>
                <div className={styles.previewName}>
                    {profile.name || "Your name"}
                </div>
                <div className={styles.previewTags}>
                    {schoolingLine(school, education) ||
                        "Your school shows up here"}
                </div>
            </div>
            <button
                type="button"
                className="btn btn-primary"
                onClick={() => setOpen(true)}
            >
                Preview Profile
            </button>
            <dialog
                ref={ref}
                className={modal.modal}
                aria-label="Profile preview"
                onClose={() => setOpen(false)}
                onClick={e => e.target === e.currentTarget && setOpen(false)}
            >
                {open && (
                    <div className={modal.modalInner}>
                        <button
                            type="button"
                            className={modal.modalClose}
                            aria-label="Close"
                            onClick={() => setOpen(false)}
                        >
                            <X size={22} />
                        </button>
                        <ProfileView
                            profile={profile}
                            relation="self"
                            inModal
                        />
                    </div>
                )}
            </dialog>
        </aside>
    );
}
