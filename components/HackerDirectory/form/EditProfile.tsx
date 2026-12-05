"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDirectory } from "@/components/HackerDirectory/DirectoryProvider";
import { ProfilePreview } from "@/components/HackerDirectory/profile/ProfilePreview";
import { saveMe } from "@/util/directory/client";
import { ApiError } from "@/util/directory/errors";
import { stillMissing } from "@/util/directory/profile";
import type {
    DirectoryData,
    Profile,
    ProfileStatus
} from "@/util/directory/types";
import { ProfileForm } from "./ProfileForm";
import styles from "./edit.module.scss";

export function EditProfile({ data }: { data: DirectoryData }) {
    const router = useRouter();
    const { refresh } = useDirectory();
    const { me } = data;
    const [profile, setProfile] = useState<Profile>(me.profile);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [serverMissing, setServerMissing] = useState<string[]>([]);
    const missing = stillMissing(serverMissing, profile);

    async function save(status?: Exclude<ProfileStatus, "none">) {
        setBusy(true);
        setError("");
        setServerMissing([]);
        try {
            await saveMe({ profile, status });
            await refresh();
            router.push("/directory/profile");
        } catch (e) {
            if (
                e instanceof ApiError &&
                e.code === "IncompleteProfile" &&
                e.missing.length
            )
                setServerMissing(e.missing);
            else setError((e as Error).message);
            setBusy(false);
        }
    }

    return (
        <div className={styles.page}>
            <div className={styles.main}>
                <ProfileForm
                    value={profile}
                    onChange={setProfile}
                    missing={missing}
                />
                <div className={styles.footer}>
                    {missing.length > 0 && (
                        <div className={styles.error} role="alert">
                            Before you can publish, add {missing.join(", ")}.
                            You can still save it as a draft.
                        </div>
                    )}
                    {error && (
                        <div className={styles.error} role="alert">
                            {error}
                        </div>
                    )}
                    <div className={styles.buttons}>
                        <button
                            type="button"
                            className="btn btn-primary"
                            disabled={busy}
                            onClick={() => save("published")}
                        >
                            {me.status === "published"
                                ? "Save changes"
                                : "Save and publish"}
                        </button>
                        <button
                            type="button"
                            className="btn"
                            disabled={busy}
                            onClick={() =>
                                save(
                                    me.status === "published"
                                        ? "draft"
                                        : undefined
                                )
                            }
                        >
                            {me.status === "published"
                                ? "Save and unpublish"
                                : "Save as draft"}
                        </button>
                    </div>
                </div>
            </div>
            <ProfilePreview
                profile={profile}
                school={me.school}
                education={me.education}
            />
        </div>
    );
}
