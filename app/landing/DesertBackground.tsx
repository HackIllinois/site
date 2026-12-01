"use client";

import { motion, type MotionValue, useTransform } from "motion/react";
import styles from "../page.module.scss";
import BackgroundSlices, { desertSlices } from "./BackgroundSlices";
import SequenceImage from "./SequenceImage";
import { sequenceAssets } from "./sequenceAssets";

const PX_PER_CQW = 14.4;

// The middle desert's planes, back to front. Each one sinks against the sky
// by `lag` cqw over the desert's scroll stretch (half above where the art
// places it at the start, half below at the end), so on screen it moves
// slower than the page. Farther planes lag more, as real depth does; the
// rock wall and saloon in front scroll at page speed.
const planes = [
    { name: "desert-sun", lag: 48 },
    { name: "desert-clouds", lag: 38 },
    { name: "desert-rocks-far", lag: 28 },
    { name: "desert-floor", lag: 16 },
    { name: "desert-rocks-near", lag: 6 }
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
    const y = useTransform(
        time,
        [0, 1],
        still
            ? ["0cqw", "0cqw"]
            : [`${-plane.lag / 2}cqw`, `${plane.lag / 2}cqw`]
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
 * clouds, rocks and ground on planes that fall behind the page as it scrolls,
 * the farthest most. `time` runs from 0 to 1 over the desert's scroll stretch;
 * `still` (reduced motion) keeps every plane where the art places it.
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
