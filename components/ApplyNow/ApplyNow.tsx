import Link from "next/link";
import type { CSSProperties } from "react";
import { type CtaId, trackClick } from "@/util/analytics";
import styles from "./ApplyNow.module.scss";

const base = "/landing/apply-now/";

type Box = { x: number; y: number; w: number; h: number };

// Figma boxes (design px) of the button's parts. The art was exported from
// the mobile sign (node 3509:22847); every part is placed relative to the
// plate, so the button scales with whatever width its parent gives it.
const PLATE: Box = { x: 134.38, y: 380.02, w: 189.89, h: 56.97 };
const PLATE_ART: Box = { x: 134.38, y: 367.16, w: 194.67, h: 86.67 };
// The neon arrow behind the plate: its red glow, and its white tube (whose
// box sets the pivot and whose centreline the tracing light follows).
const GLOW: Box = { x: 51.47, y: 265.9, w: 364, h: 290.33 };
const TUBE: Box = { x: 136.05, y: 346.46, w: 196.67, h: 127 };
// The arrow swings around the middle of its tube.
const PIVOT = { x: TUBE.x + TUBE.w / 2, y: TUBE.y + TUBE.h / 2 };
// The tube's centreline (Figma vector 3509:22859), in the same design px.
const TUBE_PATH =
    "M159.08 359.46L290.43 394.36L295.03 377.93L321.81 427.92L271.37 462.45" +
    "L276.41 444.45L145.06 409.55L177.36 391.23Z";

const pct = (value: number) => `${value * 100}%`;

/** Where `box` sits inside `frame`, in percentages of `frame`. */
function place(box: Box, frame: Box): CSSProperties {
    return {
        left: pct((box.x - frame.x) / frame.w),
        top: pct((box.y - frame.y) / frame.h),
        width: pct(box.w / frame.w),
        height: pct(box.h / frame.h)
    };
}

type Props = {
    href: string;
    /** Accessible name; it should start with the visible "Apply Now". */
    label?: string;
    className?: string;
    style?: CSSProperties;
    /** Analytics id for a click on the sign. */
    trackId?: CtaId;
};

/**
 * The neon "Apply Now" arrow sign. The link is the plate; the arrow behind it
 * keeps swinging between pointing down and up (see ApplyNow.module.scss).
 * Size it by giving it a width; its height follows the plate's proportions.
 */
export default function ApplyNow({
    href,
    label = "Apply Now",
    className,
    style,
    trackId
}: Props) {
    return (
        <Link
            href={href}
            className={`${styles.applyNow} ${className ?? ""}`}
            style={{ aspectRatio: `${PLATE.w} / ${PLATE.h}`, ...style }}
            aria-label={label}
            {...(trackId ? trackClick(trackId) : {})}
        >
            <span
                className={styles.arrow}
                style={{
                    ...place(GLOW, PLATE),
                    transformOrigin: `${pct((PIVOT.x - GLOW.x) / GLOW.w)} ${pct((PIVOT.y - GLOW.y) / GLOW.h)}`
                }}
                aria-hidden="true"
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={`${base}arrow-glow.webp`}
                    alt=""
                    className={styles.art}
                    style={place(GLOW, GLOW)}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                />
                <svg
                    className={styles.zip}
                    viewBox={`${GLOW.x} ${GLOW.y} ${GLOW.w} ${GLOW.h}`}
                    style={place(GLOW, GLOW)}
                >
                    <path
                        className={styles.zipTail}
                        d={TUBE_PATH}
                        pathLength={100}
                    />
                    <path
                        className={styles.zipHead}
                        d={TUBE_PATH}
                        pathLength={100}
                    />
                </svg>
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={`${base}plate.webp`}
                alt=""
                className={`${styles.art} ${styles.plate}`}
                style={place(PLATE_ART, PLATE)}
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                draggable={false}
            />
            <span className={styles.text}>Apply Now</span>
        </Link>
    );
}
