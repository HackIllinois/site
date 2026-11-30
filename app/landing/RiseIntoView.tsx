"use client";

import { type ReactNode, useRef } from "react";
import { motion, type MotionValue, useTransform } from "motion/react";
import { useRestingPlace, useScreenProgress } from "./useRestingPlace";

type Props = {
    className: string;
    /** Page scroll, smoothed the same way as the rest of the landing page. */
    scrollY: MotionValue<number>;
    /** Bumps whenever the page re-measures its layout. */
    layoutVersion: MotionValue<number>;
    reduceMotion: boolean;
    children: ReactNode;
};

// How far below its resting spot the art starts, in cqw.
const RISE = 10;
// The rise runs while the art's resting top moves from the bottom edge of the
// screen (1) to near its top (0.15), so all of it plays out in view.
const START = 1;
const END = 0.15;

/** Art that rises into place as it scrolls into view. */
export default function RiseIntoView({
    className,
    scrollY,
    layoutVersion,
    reduceMotion,
    children
}: Props) {
    const ref = useRef<HTMLDivElement>(null);
    const place = useRestingPlace(ref, layoutVersion);
    const risen = useScreenProgress(place, scrollY, "top", START, END);
    const y = useTransform(risen, r =>
        reduceMotion ? "0cqw" : `${RISE * (1 - r)}cqw`
    );

    return (
        <motion.div ref={ref} className={className} style={{ y }}>
            {children}
        </motion.div>
    );
}
