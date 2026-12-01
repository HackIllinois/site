import { ChallengeTierStatus } from "@/util/types";
import clsx from "clsx";
import styles from "./Saloon.module.scss";

/** The applicant's challenge status, styled as a wanted poster. */
export default function WantedPoster({
    status,
    target,
    passRatio
}: {
    status: ChallengeTierStatus;
    target: string;
    passRatio: number;
}) {
    const { bestScore, passPoints, normalizedScore, passed } = status;
    const progress =
        typeof passPoints === "number"
            ? bestScore / passPoints
            : passPoints === null || normalizedScore === null
              ? null
              : normalizedScore / passRatio;
    const fillPercent = Math.min(progress ?? 0, 1) * 100;

    let note: string;
    if (passed) {
        note = `You passed Tier ${status.tier}. Your best score is saved.`;
    } else if (progress === null) {
        note =
            "The house score for your floor plan isn’t posted yet. Your scores are saved; your target will appear once the floor plan is calibrated.";
    } else {
        note = `Reach ${target} to pass Tier ${status.tier}.`;
    }

    return (
        <aside className={styles.poster} aria-label="Selected tier status">
            <p className={styles.posterSub}>HackOutlaws Pro Level</p>
            <h2 className={styles.posterHeading}>WANTED</h2>
            <p className={styles.posterSub}>
                A gang boss who can beat the house
            </p>
            <hr className={styles.posterRule} />

            <dl className={styles.posterStats}>
                <div className={styles.posterStat}>
                    <dt>Floor plan</dt>
                    <dd>{status.instanceId}</dd>
                </div>
                <div className={styles.posterStat}>
                    <dt>Best haul</dt>
                    <dd>{status.bestScore}</dd>
                </div>
                <div className={styles.posterStat}>
                    <dt>Attempts</dt>
                    <dd>{status.attempts}</dd>
                </div>
            </dl>

            {progress !== null && (
                <div
                    className={styles.meter}
                    role="meter"
                    aria-label="Progress toward the tier point target"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(fillPercent)}
                >
                    <div
                        className={clsx(
                            styles.meterFill,
                            passed && styles.meterFillPassed
                        )}
                        style={{ width: `${fillPercent}%` }}
                    />
                </div>
            )}

            <p className={styles.posterNote}>{note}</p>

            <span className={passed ? styles.stampPassed : styles.stampPending}>
                {passed ? "PASSED" : "AT LARGE"}
            </span>

            <p className={styles.posterReward}>Tier {status.tier}</p>
        </aside>
    );
}
