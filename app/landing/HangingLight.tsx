import type { Ref } from "react";
import styles from "../page.module.scss";
import SequenceImage from "./SequenceImage";

type Props = {
    className: string;
    ref?: Ref<HTMLDivElement>;
};

/**
 * A swaying lamp on the saloon wall. Its glow is three soft-light circles
 * (per the design) rather than part of the art, so it blends into the wall
 * behind it instead of sitting on top of it.
 */
export default function HangingLight({ className, ref }: Props) {
    return (
        <div
            ref={ref}
            className={`${styles.hangingLight} ${className}`}
            aria-hidden="true"
        >
            <SequenceImage name="hanging-light" />
            <span className={`${styles.lightGlow} ${styles.lightGlowOuter}`} />
            <span className={`${styles.lightGlow} ${styles.lightGlowMiddle}`} />
            <span className={`${styles.lightGlow} ${styles.lightGlowInner}`} />
        </div>
    );
}
