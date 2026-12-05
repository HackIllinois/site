import Link from "next/link";
import type { ProfileStatus } from "@/util/directory/types";
import styles from "./closed.module.scss";

export function ClosedDirectory({ status }: { status: ProfileStatus }) {
    return (
        <div className={styles.wrap}>
            <div className={styles.tiles} aria-hidden>
                {Array.from({ length: 12 }, (_, i) => (
                    <div key={i} className={`${styles.tile} tile-pattern`} />
                ))}
            </div>
            <div className={styles.panel}>
                <h2 className={styles.title}>The directory isn’t open yet</h2>
                <p>
                    It opens once enough hackers have joined, so there’s
                    actually someone to find. Your profile goes live the moment
                    it does.
                </p>
                <Link href="/directory/profile" className="btn btn-primary">
                    {status === "none"
                        ? "Create your profile"
                        : "Review your profile"}
                </Link>
            </div>
        </div>
    );
}
