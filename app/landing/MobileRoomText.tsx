import styles from "./MobileLanding.module.scss";
import { stats } from "./landingCopy";

// The phone room's lettering, laid over the blank art. Used in the room and
// in the view of it through the doorway (where it is aria-hidden).

const places = [styles.statOne, styles.statTwo, styles.statThree];

/** Last year's numbers, on the photo frames in room-base. */
export function RoomStats() {
    return (
        <ul className={styles.stats}>
            {stats.map((stat, i) => (
                <li key={stat} className={places[i]}>
                    {stat}
                </li>
            ))}
        </ul>
    );
}

export function LastYearHeading() {
    return (
        <h2 className={`${styles.roomHeading} ${styles.lastYear}`}>
            <span>Last year</span> <span>we had…</span>
        </h2>
    );
}

export function HackersHeading() {
    return (
        <h2 className={`${styles.roomHeading} ${styles.hackersHeading}`}>
            <span>Hear from</span> <span>the Hackers</span>
        </h2>
    );
}
