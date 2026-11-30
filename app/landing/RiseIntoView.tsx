"use client";

import { type ReactNode, useEffect, useRef } from "react";
import {
    motion,
    type MotionValue,
    useMotionValue,
    useTransform
} from "motion/react";
import { clamp01 } from "./SaloonEntrance";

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

/**
 * Art that rises into place as it scrolls into view. Its resting position is
 * measured once per layout change, so scrolling never reads layout.
 */
export default function RiseIntoView({
    className,
    scrollY,
    layoutVersion,
    reduceMotion,
    children
}: Props) {
    const ref = useRef<HTMLDivElement>(null);
    // Resting top in page pixels, and the screen height.
    const place = useMotionValue({ top: 0, screen: 0 });

    useEffect(() => {
        const measure = () => {
            const el = ref.current;
            if (!el) return;
            const lift = new DOMMatrix(getComputedStyle(el).transform).m42;
            place.set({
                top: el.getBoundingClientRect().top + window.scrollY - lift,
                screen: document.documentElement.clientHeight
            });
        };
        measure();
        return layoutVersion.on("change", measure);
    }, [layoutVersion, place]);

    const y = useTransform(() => {
        const { top, screen } = place.get();
        const scroll = scrollY.get();
        if (reduceMotion || screen <= 0) return "0cqw";
        const at = (top - scroll) / screen;
        return `${RISE * clamp01((at - END) / (START - END))}cqw`;
    });

    return (
        <motion.div ref={ref} className={className} style={{ y }}>
            {children}
        </motion.div>
    );
}
