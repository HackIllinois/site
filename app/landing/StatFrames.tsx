import styles from "../page.module.scss";
import { stats } from "./landingCopy";

const places = [styles.statOne, styles.statTwo, styles.statThree];

/**
 * Last year's numbers, lettered over the three photo frames on the saloon
 * wall (bg-saloon-1). Used in the scene and, with `className` moving it to
 * the door's coordinates, in the view through the doorway.
 */
export function StatFrames({ className = "" }: { className?: string }) {
    return (
        <ul className={`${styles.stats} ${className}`}>
            {stats.map((stat, i) => (
                <li key={stat} className={places[i]}>
                    {stat}
                </li>
            ))}
        </ul>
    );
}
