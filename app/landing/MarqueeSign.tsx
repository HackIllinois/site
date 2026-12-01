"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import SequenceImage from "./SequenceImage";
import styles from "../page.module.scss";

// How long each bulb pattern stays lit.
const SWAP_MS = 1000;

/**
 * The marquee sign (Figma: HackIllinois 2027 Website, SIGN 3367:2376),
 * alternating between its own bulbs and the flickered pattern (team library,
 * Group 292). That pattern is an overlay of just the bulb discs, and only its
 * visibility is toggled, the same swap the mobile sign uses. The
 * timer runs only while the sign is on screen and the tab is visible, and
 * only this component re-renders on each swap.
 */
export default function MarqueeSign({ children }: { children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    const onScreen = useInView(ref);
    const reduceMotion = useReducedMotion();
    const [alternate, setAlternate] = useState(false);

    useEffect(() => {
        if (!onScreen || reduceMotion) return;
        const interval = window.setInterval(() => {
            if (!document.hidden) setAlternate(current => !current);
        }, SWAP_MS);
        return () => window.clearInterval(interval);
    }, [onScreen, reduceMotion]);

    return (
        <div ref={ref} className={styles.signLayer}>
            <SequenceImage name="desktop-sign" sizes="70vw" priority />
            <SequenceImage
                name="desktop-sign-bulbs"
                className={styles.signAlternate}
                style={{ visibility: alternate ? "visible" : "hidden" }}
            />
            {children}
        </div>
    );
}
