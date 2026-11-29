"use client";

import { useEffect, useRef, useState } from "react";
import styles from "../track.module.scss";

const FRAME_DURATION_MS = 111;

// Each frame is cropped differently, so frames are pinned to the centre of the
// cactus's hat (measured per frame). The cactus stays put while its arm and the
// glass move; aligning on the glass instead made the body jump sideways.

const frames = [
    {
        src: "/challenge/saloon/cactus/frame-0.webp",
        width: 730,
        height: 777,
        bodyAnchor: { x: 426, y: 352 }
    },
    {
        src: "/challenge/saloon/cactus/frame-1.webp",
        width: 691,
        height: 756,
        bodyAnchor: { x: 387, y: 340 }
    },
    {
        src: "/challenge/saloon/cactus/frame-2.webp",
        width: 541,
        height: 642,
        bodyAnchor: { x: 270, y: 325 }
    },
    {
        src: "/challenge/saloon/cactus/frame-3.webp",
        width: 572,
        height: 655,
        bodyAnchor: { x: 260, y: 336 }
    },
    {
        src: "/challenge/saloon/cactus/frame-4.webp",
        width: 679,
        height: 719,
        bodyAnchor: { x: 366, y: 400 }
    },
    {
        src: "/challenge/saloon/cactus/frame-5.webp",
        width: 774,
        height: 718,
        bodyAnchor: { x: 461, y: 399 }
    },
    {
        src: "/challenge/saloon/cactus/frame-6.webp",
        width: 778,
        height: 793,
        bodyAnchor: { x: 465, y: 474 }
    },
    {
        src: "/challenge/saloon/cactus/frame-7.webp",
        width: 778,
        height: 797,
        bodyAnchor: { x: 465, y: 478 }
    }
] as const;

const LAST_FRAME_INDEX = frames.length - 1;
const STAGE_WIDTH = frames[LAST_FRAME_INDEX].width;
const STAGE_HEIGHT = frames[LAST_FRAME_INDEX].height;
const FINAL_BODY_ANCHOR = frames[LAST_FRAME_INDEX].bodyAnchor;

export default function CactusAnimation() {
    const stageRef = useRef<HTMLDivElement>(null);
    const hasPlayedRef = useRef(false);
    const [frameIndex, setFrameIndex] = useState(0);

    useEffect(() => {
        let cancelled = false;
        let intervalId: number | undefined;
        let observer: IntersectionObserver | undefined;

        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        );

        if (reducedMotion.matches) {
            setFrameIndex(LAST_FRAME_INDEX);
            return;
        }

        const preloadFrames = frames.map(
            frame =>
                new Promise<void>(resolve => {
                    const image = new window.Image();
                    image.onload = () => resolve();
                    image.onerror = () => resolve();
                    image.src = frame.src;
                })
        );

        const play = () => {
            if (hasPlayedRef.current) {
                return;
            }

            hasPlayedRef.current = true;
            let nextFrame = 0;
            setFrameIndex(nextFrame);

            intervalId = window.setInterval(() => {
                nextFrame += 1;
                setFrameIndex(nextFrame);

                if (nextFrame === LAST_FRAME_INDEX) {
                    window.clearInterval(intervalId);
                }
            }, FRAME_DURATION_MS);
        };

        void Promise.all(preloadFrames).then(() => {
            if (cancelled || !stageRef.current) {
                return;
            }

            observer = new IntersectionObserver(
                entries => {
                    if (entries.some(entry => entry.isIntersecting)) {
                        play();
                        observer?.disconnect();
                    }
                },
                {
                    rootMargin: "0px 0px -50% 0px",
                    threshold: 0.1
                }
            );
            observer.observe(stageRef.current);
        });

        return () => {
            cancelled = true;
            observer?.disconnect();
            if (intervalId !== undefined) {
                window.clearInterval(intervalId);
            }
        };
    }, []);

    const frame = frames[frameIndex];

    return (
        <div
            ref={stageRef}
            className={styles.cactusAnimation}
            aria-hidden="true"
        >
            {/* These frames are pre-encoded and preloaded before playback. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                className={styles.cactusFrame}
                src={frame.src}
                width={frame.width}
                height={frame.height}
                alt=""
                draggable={false}
                decoding="sync"
                style={{
                    width: `${(frame.width / STAGE_WIDTH) * 100}%`,
                    left: `${(FINAL_BODY_ANCHOR.x / STAGE_WIDTH) * 100}%`,
                    top: `${(FINAL_BODY_ANCHOR.y / STAGE_HEIGHT) * 100}%`,
                    transform: `translate(-${(frame.bodyAnchor.x / frame.width) * 100}%, -${(frame.bodyAnchor.y / frame.height) * 100}%)`
                }}
            />
        </div>
    );
}
