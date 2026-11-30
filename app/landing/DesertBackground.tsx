"use client";

import { motion, type MotionValue, useTransform } from "motion/react";
import styles from "../page.module.scss";
import BackgroundSlices, { desertSlices } from "./BackgroundSlices";
import SequenceImage from "./SequenceImage";
import { sequenceAssets } from "./sequenceAssets";

const PX_PER_CQW = 14.4;

// The middle desert's planes, back to front. `depth` is how far (cqw) each
// one travels either side of where the art places it: nearer planes travel
// further, so they rise past the sky faster as the page scrolls.
const planes = [
    { name: "desert-rocks-far", depth: 1.5 },
    { name: "desert-floor", depth: 3 },
    { name: "desert-rocks-near", depth: 3.5 }
] as const;

type Plane = (typeof planes)[number];

function DesertPlane({
    plane,
    origin,
    shift
}: {
    plane: Plane;
    origin: number;
    shift: MotionValue<number>;
}) {
    const asset = sequenceAssets[plane.name];
    const y = useTransform(shift, s => `${s * plane.depth}cqw`);
    return (
        <motion.div
            className={styles.desertPlane}
            style={{
                y,
                top: `${(asset.y - origin) / PX_PER_CQW}cqw`,
                left: `${asset.x / PX_PER_CQW}cqw`,
                width: `${asset.width / PX_PER_CQW}cqw`
            }}
        >
            <SequenceImage
                name={plane.name}
                sizes={`${Math.round((asset.width / 1440) * 100)}vw`}
                decodeEarly
            />
        </motion.div>
    );
}

/**
 * The desert above the saloon: the sky slices, with the middle desert's
 * rocks and ground on planes that drift apart as the page scrolls.
 * `shift` runs from 1 (planes low) to -1 (planes high); 0 is the art as
 * drawn.
 */
export default function DesertBackground({
    origin,
    shift,
    priority = false,
    decodeEarly = false
}: {
    origin: number;
    shift: MotionValue<number>;
    priority?: boolean;
    decodeEarly?: boolean;
}) {
    return (
        <>
            <BackgroundSlices
                slices={desertSlices}
                origin={origin}
                priority={priority}
                decodeEarly={decodeEarly}
            />
            {planes.map(plane => (
                <DesertPlane
                    key={plane.name}
                    plane={plane}
                    origin={origin}
                    shift={shift}
                />
            ))}
        </>
    );
}
