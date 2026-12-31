import type { CSSProperties } from "react";
import shared from "@/components/Frontier/Frontier.module.scss";
import styles from "./SignText.module.scss";

type Props = {
    /** The desktop sign has the name on one line; the phone sign on two. */
    layout: "desktop" | "mobile";
    style?: CSSProperties;
};

/**
 * The words on the marquee sign: the event's name (the page's h1), the
 * registration deadlines and the dates. Laid over the sign art, which has
 * blank panels for them; sizes are in widths of the sign.
 */
export default function SignText({ layout, style }: Props) {
    return (
        <div className={`${styles.signText} ${styles[layout]}`} style={style}>
            <h1 id="event-name" className={styles.name}>
                Hack
                <wbr />
                Illinois
                {/* A no-break space: a plain one would collapse at the end of
                    the visible line, and copied text would read
                    "HackIllinois2027". */}
                <span className={shared.hidden}>
                    {"\u00a0"}2027: Forge Your Frontier
                </span>
            </h1>
            <p className={styles.deadlines}>
                <span className={styles.deadlinesLabel}>
                    Registration Deadlines
                    <span className={shared.hidden}>:</span>
                </span>{" "}
                <span className={styles.deadlinesDates}>
                    <span>Priority: January 15th</span>{" "}
                    <span>Regular: January 29th</span>
                </span>
            </p>
            <p className={styles.when}>
                <span>February</span>{" "}
                <span>
                    26th–28th<span className={shared.hidden}>,</span>
                </span>{" "}
                <span>University of Illinois</span>{" "}
                <span>Urbana-Champaign</span>
            </p>
        </div>
    );
}
