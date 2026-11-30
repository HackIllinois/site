"use client";

import { motion, type MotionValue, useTransform } from "motion/react";
import styles from "../page.module.scss";
import BackgroundSlices, { desertSlices } from "./BackgroundSlices";
import SequenceImage from "./SequenceImage";
import { sequenceAssets } from "./sequenceAssets";

const PX_PER_CQW = 14.4;

// The middle desert's planes, back to front. `depth` is how far (cqw) each
// one travels either side of where the art places it. `window` is the part
// of the desert's scroll stretch (0 to 1) it travels in: each plane sets off
// a little after the one behind it, so the scene comes apart back to front.
const planes = [
    { name: "desert-sun", depth: 5, window: [0, 0.6] },
    { name: "desert-clouds", depth: 3, window: [0.1, 0.7] },
    { name: "desert-rocks-far", depth: 4, window: [0.2, 0.8] },
    { name: "desert-floor", depth: 9, window: [0.3, 0.9] },
    { name: "desert-rocks-near", depth: 12, window: [0.4, 1] }
] as const;

type Plane = (typeof planes)[number];

function DesertPlane({
    plane,
    origin,
    time,
    still
}: {
    plane: Plane;
    origin: number;
    time: MotionValue<number>;
    still: boolean;
}) {
    const asset = sequenceAssets[plane.name];
    // Low (+depth) before its window, high (-depth) after it.
    const y = useTransform(
        time,
        [...plane.window],
        still ? ["0cqw", "0cqw"] : [`${plane.depth}cqw`, `${-plane.depth}cqw`]
    );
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
 * The desert above the saloon: the sky slices, with the middle desert's sun,
 * clouds, rocks and ground on planes that drift apart as the page scrolls.
 * `time` runs from 0 to 1 over the desert's scroll stretch; `still` (reduced
 * motion) keeps every plane where the art places it.
 */
export default function DesertBackground({
    origin,
    time,
    still,
    priority = false,
    decodeEarly = false
}: {
    origin: number;
    time: MotionValue<number>;
    still: boolean;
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
                    time={time}
                    still={still}
                />
            ))}
        </>
    );
}
