"use client";

import { useCallback, useEffect, useRef } from "react";
import styles from "../track.module.scss";

// Measured on the 1440px roulette artwork. The rotor sprite is the number ring,
// cone and hub cut out of that artwork; pockets are 10° wide, starting at 0°.
const POCKET_COUNT = 36;
const POCKET_DEGREES = 360 / POCKET_COUNT;
// Track and pocket radii as percentages of the wheel's width (412px on the
// 1440px artwork), so the ball stays on the wheel at any size.
const TRACK_DISTANCE = (244 / 412) * 100;
const POCKET_DISTANCE = (137 / 412) * 100;
const LAUNCH_ANGLE = 180;
const ORBIT_MS = 2700;
const LAND_MS = 4200;
const SPIN_MS = 5200;

type Pose = {
    wheel: number;
    ballAngle: number;
    ballDistance: number;
};

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function randomPocketAngle() {
    const pocket = Math.floor(Math.random() * POCKET_COUNT);
    return pocket * POCKET_DEGREES + POCKET_DEGREES / 2;
}

export default function RouletteWheel() {
    const wheelRef = useRef<HTMLButtonElement>(null);
    const rotorRef = useRef<HTMLDivElement>(null);
    const ballRef = useRef<HTMLSpanElement>(null);
    const poseRef = useRef<Pose>({
        wheel: 0,
        ballAngle: LAUNCH_ANGLE,
        ballDistance: TRACK_DISTANCE
    });
    const frameRef = useRef<number | undefined>(undefined);
    const reducedMotionRef = useRef(false);

    const render = useCallback(() => {
        const { wheel, ballAngle, ballDistance } = poseRef.current;
        if (rotorRef.current) {
            rotorRef.current.style.transform = `rotate(${wheel}deg)`;
        }
        if (ballRef.current) {
            // Keep the ball's shading fixed as it travels around the wheel.
            ballRef.current.style.transform =
                `translate(-50%, -50%) rotate(${ballAngle}deg) ` +
                `translateX(${ballDistance}cqw) rotate(${-ballAngle}deg)`;
        }
    }, []);

    const spin = useCallback(() => {
        if (frameRef.current !== undefined) {
            return;
        }
        const pose = poseRef.current;

        if (reducedMotionRef.current) {
            pose.ballAngle = pose.wheel + randomPocketAngle();
            pose.ballDistance = POCKET_DISTANCE;
            render();
            return;
        }

        const from = pose.wheel;
        const turn = 720 + Math.random() * 360;
        const landingWheel = from + turn * easeOutCubic(LAND_MS / SPIN_MS);
        const toPocket =
            (LAUNCH_ANGLE - landingWheel - randomPocketAngle()) % 360;
        const ballTurn = 5 * 360 + ((toPocket + 360) % 360);
        const start = performance.now();

        const tick = (now: number) => {
            const elapsed = Math.min(now - start, SPIN_MS);
            const flight = Math.min(elapsed, LAND_MS);
            const drop = Math.max(
                0,
                (flight - ORBIT_MS) / (LAND_MS - ORBIT_MS)
            );
            pose.wheel = from + turn * easeOutCubic(elapsed / SPIN_MS);

            // ponytail: Ease into the pocket. Add deflector bounces during the drop if needed.
            pose.ballAngle =
                LAUNCH_ANGLE -
                ballTurn * easeOutCubic(flight / LAND_MS) +
                (pose.wheel - landingWheel) * drop;
            pose.ballDistance =
                TRACK_DISTANCE +
                (POCKET_DISTANCE - TRACK_DISTANCE) * easeInOutCubic(drop);
            render();

            if (elapsed < SPIN_MS) {
                frameRef.current = requestAnimationFrame(tick);
            } else {
                pose.wheel %= 360;
                frameRef.current = undefined;
            }
        };

        frameRef.current = requestAnimationFrame(tick);
    }, [render]);

    useEffect(() => {
        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        );
        reducedMotionRef.current = reducedMotion.matches;
        render();

        if (reducedMotion.matches) {
            spin();
            return;
        }

        const wheel = wheelRef.current;
        if (!wheel) {
            return;
        }
        const observer = new IntersectionObserver(
            entries => {
                if (entries.some(entry => entry.isIntersecting)) {
                    observer.disconnect();
                    spin();
                }
            },
            // Half the phone wheel is offscreen. Count the whole viewport so
            // centering the table is enough to start the spin on short phones.
            window.matchMedia("(max-width: 850px)").matches
                ? { threshold: 0.25 }
                : { rootMargin: "0px 0px -35% 0px", threshold: 0.4 }
        );
        observer.observe(wheel);

        return () => {
            observer.disconnect();
            if (frameRef.current !== undefined) {
                cancelAnimationFrame(frameRef.current);
                frameRef.current = undefined;
            }
        };
    }, [render, spin]);

    return (
        <button
            ref={wheelRef}
            type="button"
            className={styles.wheel}
            onClick={spin}
            aria-label="Spin the roulette wheel"
        >
            <div ref={rotorRef} className={styles.rotor} />
            <svg
                className={styles.hubShadow}
                viewBox="0 0 412 412"
                aria-hidden="true"
            >
                <defs>
                    <filter id="roulette-hub-blur">
                        <feGaussianBlur stdDeviation="2.5" />
                    </filter>
                    <mask id="roulette-hub-mask">
                        <rect width="412" height="412" fill="#fff" />
                        <circle cx="206" cy="206" r="17" fill="#000" />
                    </mask>
                </defs>
                <g mask="url(#roulette-hub-mask)">
                    <circle
                        cx="216"
                        cy="219"
                        r="18"
                        fill="#1b0a00"
                        opacity="0.55"
                        filter="url(#roulette-hub-blur)"
                    />
                </g>
            </svg>
            <span ref={ballRef} className={styles.ball} />
        </button>
    );
}
