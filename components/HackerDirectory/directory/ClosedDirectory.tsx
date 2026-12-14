import Link from "next/link";
import type { ProfileStatus } from "@/util/directory/types";
import styles from "./closed.module.scss";

const COPY = {
    closed: {
        title: "The directory isn’t open yet",
        body: "It opens once enough hackers have joined, so there’s actually someone to find. Your profile goes live the moment it does."
    },
    unlisted: {
        title: "Publish your profile to see the directory",
        body: "The directory is only visible to hackers who have a profile in it. Once yours is published, you can browse everyone else."
    }
};

/** In place of the directory while it's closed, or while the viewer has no published profile. */
export function ClosedDirectory({
    status,
    reason = "closed"
}: {
    status: ProfileStatus;
    reason?: keyof typeof COPY;
}) {
    const copy = COPY[reason];
    return (
        <div className={styles.wrap}>
            <div className={styles.tiles} aria-hidden>
                {Array.from({ length: 12 }, (_, i) => (
                    <div key={i} className={`${styles.tile} tile-pattern`} />
                ))}
            </div>
            <div className={styles.panel}>
                <h2 className={styles.title}>{copy.title}</h2>
                <p>{copy.body}</p>
                <Link href="/directory/profile" className="btn btn-primary">
                    {status === "none"
                        ? "Create your profile"
                        : status === "draft"
                          ? "Publish your profile"
                          : "Review your profile"}
                </Link>
            </div>
        </div>
    );
}
