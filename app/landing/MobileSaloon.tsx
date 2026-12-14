"use client";

import Link from "next/link";
import ApplyNow from "@/components/ApplyNow/ApplyNow";
import { SignGate } from "./SignGate";
import { useEffect, useRef, useState } from "react";
import {
    motion,
    type MotionValue,
    useInView,
    useMotionValue,
    useMotionValueEvent,
    useScroll,
    useTransform
} from "motion/react";
import shared from "@/components/Frontier/Frontier.module.scss";
import { trackClick, trackSection } from "@/util/analytics";
import MarqueeClock from "./MarqueeClock";
import MobileLayer, { cq, layerBox } from "./MobileLayer";
import { mobileDoorway, mobileLayers, mobileSign } from "./mobileLayers";
import styles from "./MobileLanding.module.scss";
import useMobilePaused from "./useMobilePaused";
import { HackersHeading, LastYearHeading, RoomStats } from "./MobileRoomText";

// The exterior (sky down to the saloon porch) is Figma y 0 to EXT_H; the room
// starts at ROOM_TOP, under the porch. Keep in sync with
// MobileLanding.module.scss.
export const EXT_H = 1902;
export const ROOM_TOP = 1569;

// The bartender stands behind the bar, whose top edge is at Figma y 2403.
// Both copies of him are clipped just below it, so however far down his rise
// starts, his legs and boots never show under the counter.
const BAR_TOP = 2404;
const BARTENDER = mobileLayers["room-bartender"];
export const bartenderClip = `inset(0 0 ${cq(BARTENDER.y + BARTENDER.h - BAR_TOP)} 0)`;

// The bird on the saloon roof (from the desktop design, scaled like the facade).
const BIRD = { x: 77.79, y: 1108.78, w: 27.14, h: 72.71 };
// The facade is the desktop one scaled down; the desktop door art (225 x 293)
// covers its 216 x 285 doorway with a 1px / 5px margin.
const DOOR_K = mobileDoorway.w / 216;
const doorBox = {
    left: mobileDoorway.x - DOOR_K,
    top: mobileDoorway.y - 5 * DOOR_K,
    width: 225 * DOOR_K,
    height: 293 * DOOR_K
};
const FRONT = mobileLayers["ext-front"];
// The fill behind the porch starts here, below the rocks.
const FILL_TOP = 1380;

// Pin timeline (fraction of the pinned scroll), as on desktop.
const DOORS_START = 0.08;
const DOORS_END = 0.3;
const DOLLY_END = 0.32;
// The camera keeps moving until the pin lets go, so the room glides into
// the place the page takes over from rather than waiting there.
const ZOOM_END = 1;
const FADE_START = 0.74;
const FADE_END = 0.88;
const DOLLY_ZOOM = 1.7;
// How much of the room's width the doorway shows before the camera moves.
const ROOM_VIEW_AT_DOOR = 0.55;
// The saloon sits this much lower (Figma px) before it scrolls fully in.
const APPROACH_RISE = 20;
// The camera lands this far (Figma px) below the top of the room, so the
// doorway frames the picture wall and the room carries on lower, as on
// desktop. Keep in sync with .room in MobileLanding.module.scss.
export const ROOM_LANDING = 260;
const doorStates = ["closed", "opening", "open"] as const;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Metrics = {
    /** px per Figma px */
    u: number;
    /** 100lvh in px (the tallest the screen gets, so the pinned scene always reaches the bottom on iOS) */
    vh: number;
    trackTop: number;
    pin: number;
};

type Camera = {
    exX: number;
    exY: number;
    exS: number;
    inX: number;
    inY: number;
    inS: number;
};
const identity: Camera = { exX: 0, exY: 0, exS: 1, inX: 0, inY: 0, inS: 1 };

/**
 * The camera, in px. The exterior scales around the doorway; the room behind
 * it grows more slowly, like a room some distance behind the door, so the
 * doorway first frames the picture wall. Both end together: the exterior
 * gone and the room at scale 1 with its top ROOM_LANDING above the top of
 * the screen, which is where the in-page room sits when the pin lets go.
 */
function camera(q: number, rise: number, m: Metrics): Camera {
    const { u, vh } = m;
    const w = 402 * u;
    const top = vh - EXT_H * u; // the sticky scene's top on screen
    const doorX = (mobileDoorway.x + mobileDoorway.w / 2) * u;
    const doorY = (mobileDoorway.y + mobileDoorway.h / 2) * u + rise;
    const halfW = (mobileDoorway.w / 2) * u;
    const halfH = (mobileDoorway.h / 2) * u;
    const zoomEnd = Math.max(vh / (2 * halfH), w / (2 * halfW)) * 1.12;
    const roomStart = (2 * halfW) / (ROOM_VIEW_AT_DOOR * w);
    const depth = Math.log(1 / roomStart) / Math.log(zoomEnd);
    // The room point that ends in the middle of the screen.
    const anchorX = w / 2;
    const anchorY = vh / 2 + ROOM_LANDING * u;
    const midX = w / 2;
    const midY = vh * 0.55;

    let zoom: number;
    let cx: number;
    let cy: number;
    if (q <= DOLLY_END) {
        const t = ease(clamp01(q / DOLLY_END));
        zoom = lerp(1, DOLLY_ZOOM, t);
        cx = lerp(doorX, midX, t);
        cy = lerp(top + doorY, midY, t);
    } else {
        const t = ease(clamp01((q - DOLLY_END) / (ZOOM_END - DOLLY_END)));
        zoom = DOLLY_ZOOM * Math.pow(zoomEnd / DOLLY_ZOOM, t);
        // Head for the middle of the screen, where the anchor ends up.
        const along = (zoom - DOLLY_ZOOM) / (zoomEnd - DOLLY_ZOOM);
        cx = lerp(midX, w / 2, along);
        cy = lerp(midY, vh / 2, along);
    }
    const inS = Math.min(1, Math.pow(zoom / zoomEnd, depth));
    return {
        exX: cx - zoom * doorX,
        exY: cy - top - zoom * doorY,
        exS: zoom,
        inX: cx - inS * anchorX,
        inY: cy - top - inS * anchorY,
        inS
    };
}

/** Swaps the sign between its own bulbs and the alternate pattern every second while it is on screen. */
function SignBulbs({ reduceMotion }: { reduceMotion: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const onScreen = useInView(ref);
    const [alternate, setAlternate] = useState(false);
    useEffect(() => {
        if (!onScreen || reduceMotion) return;
        const interval = window.setInterval(() => {
            if (!document.hidden) setAlternate(current => !current);
        }, 1000);
        return () => window.clearInterval(interval);
    }, [onScreen, reduceMotion]);
    // The alternate frame covers the sign layer: just the bulb discs, in the
    // states of the alternate-lights design (team library node 3342:454).
    const sign = mobileLayers["ext-sign"];
    return (
        <div
            ref={ref}
            className={styles.signBulbs}
            style={{ top: cq(sign.y), height: cq(sign.h) }}
            aria-hidden="true"
            {...trackSection("landing_marquee")}
        >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src="/landing/mobile/ext-sign-bulbs-alt.webp"
                alt=""
                style={{ visibility: alternate ? "visible" : "hidden" }}
                loading="lazy"
                draggable={false}
            />
        </div>
    );
}

// The fill behind the porch, with a hole at the doorway so the room shows.
const fillHole = (() => {
    const h = mobileDoorway;
    const toPct = (x: number, y: number) =>
        `${(x / 402) * 100}% ${((y - FILL_TOP) / (EXT_H - FILL_TOP)) * 100}%`;
    return (
        "polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, " +
        `${toPct(h.x, h.y)}, ${toPct(h.x, h.y + h.h)}, ` +
        `${toPct(h.x + h.w, h.y + h.h)}, ${toPct(h.x + h.w, h.y)}, ` +
        `${toPct(h.x, h.y)})`
    );
})();

type Props = {
    reduceMotion: boolean;
    /** The in-page bartender's rise, so the copy in the doorway matches. */
    bartenderY: MotionValue<string>;
    /**
     * The in-page room's opacity. Safari on iOS cuts the pinned scene off
     * above its floating address bar and shows the page below it, so the
     * room stays invisible until the scene hands over to it.
     */
    roomOpacity: MotionValue<number>;
};

/**
 * The top of the mobile page: the sky, sign and desert, then the saloon.
 * When the saloon reaches the bottom of the screen the scene pins, the doors
 * swing open and the camera moves through the doorway into the room, like
 * the desktop entrance.
 */
export default function MobileSaloon({
    reduceMotion,
    bartenderY,
    roomOpacity
}: Props) {
    const trackRef = useRef<HTMLDivElement>(null);
    const probeRef = useRef<HTMLDivElement>(null);
    const metrics = useRef<Metrics | null>(null);
    const version = useMotionValue(0);

    useEffect(() => {
        const track = trackRef.current;
        const probe = probeRef.current;
        if (!track || !probe) return;
        const measure = () => {
            const u = track.clientWidth / 402;
            metrics.current = {
                u,
                vh: probe.offsetHeight,
                trackTop: track.getBoundingClientRect().top + window.scrollY,
                pin: Math.max(0, track.offsetHeight - EXT_H * u)
            };
            version.set(version.get() + 1);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(track);
        observer.observe(probe);
        window.addEventListener("resize", measure);
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", measure);
        };
    }, [version]);

    const { scrollY } = useScroll();
    // Everything the scene needs from the scroll position, in one pass.
    const state = useTransform(() => {
        version.get();
        const y = scrollY.get();
        const m = metrics.current;
        if (!m) return { q: 0, a: 0, descent: 0, rise: 0, cam: identity };
        const pinStart = m.trackTop + EXT_H * m.u - m.vh;
        // 0 when the scene pins, 1 when it lets go.
        const q = m.pin > 0 ? clamp01((y - pinStart) / m.pin) : 0;
        // The last screen of scroll before the pin.
        const a = clamp01((y - (pinStart - m.vh)) / m.vh);
        // From the top of the page to the pin, for the parallax.
        const descent = clamp01(
            (y - m.trackTop) / Math.max(1, pinStart - m.trackTop)
        );
        const rise = reduceMotion ? 0 : (1 - a) * APPROACH_RISE * m.u;
        return {
            q,
            a,
            descent,
            rise,
            cam: reduceMotion ? identity : camera(q, rise, m)
        };
    });
    const pin = useTransform(state, s => s.q);
    const approach = useTransform(state, s => s.a);
    const descent = useTransform(state, s => s.descent);
    const rise = useTransform(state, s => s.rise);
    const exX = useTransform(state, s => s.cam.exX);
    const exY = useTransform(state, s => s.cam.exY);
    const exS = useTransform(state, s => s.cam.exS);
    const inX = useTransform(state, s => s.cam.inX);
    const inY = useTransform(state, s => s.cam.inY);
    const inS = useTransform(state, s => s.cam.inS);

    const exteriorOpacity = useTransform(pin, q =>
        reduceMotion
            ? 1
            : 1 - clamp01((q - FADE_START) / (FADE_END - FADE_START))
    );
    const exteriorVisibility = useTransform(pin, q =>
        !reduceMotion && q >= FADE_END ? "hidden" : "visible"
    );
    // Above the in-page room while pinned; gone once the room takes over.
    const sceneZ = useTransform(pin, q => (q > 0 && q < 1 ? 30 : 2));
    // The room can only show through the doorway as the saloon approaches.
    // Before that, keep it from showing behind the still-loading sky.
    const roomVisibility = useTransform(approach, a =>
        a > 0 ? "visible" : "hidden"
    );
    const sceneVisibility = useTransform(pin, q =>
        !reduceMotion && q >= 1 ? "hidden" : "visible"
    );
    const showRoom = (q: number) =>
        roomOpacity.set(reduceMotion || q >= 1 ? 1 : 0);
    useMotionValueEvent(pin, "change", showRoom);
    useEffect(() => showRoom(pin.get()));
    const doorFrame = useTransform(pin, q =>
        reduceMotion
            ? 0
            : Math.round(
                  clamp01((q - DOORS_START) / (DOORS_END - DOORS_START)) * 2
              )
    );
    const closedVisibility = useTransform(doorFrame, f =>
        f === 0 ? "visible" : "hidden"
    );
    const openingVisibility = useTransform(doorFrame, f =>
        f === 1 ? "visible" : "hidden"
    );
    const openVisibility = useTransform(doorFrame, f =>
        f === 2 ? "visible" : "hidden"
    );
    const doorVisibility = [
        closedVisibility,
        openingVisibility,
        openVisibility
    ];

    const rocksYcq = useTransform(descent, v =>
        cq(reduceMotion ? 0 : lerp(10, -6, clamp01((v - 0.15) / 0.85)))
    );
    const rocksScale = useTransform(
        descent,
        [0.15, 1],
        reduceMotion ? [1, 1] : [1.04, 1]
    );
    const fogY = useTransform(
        descent,
        [0, 0.8],
        reduceMotion ? ["0cqw", "0cqw"] : ["0cqw", cq(-14)]
    );
    const approachScale = useTransform(
        approach,
        [0, 1],
        reduceMotion ? [1, 1] : [0.97, 1]
    );

    // The exterior and the room seen through the doorway are layers the
    // browser draws once at their first scale (will-change) and then
    // stretches, which blurs the lettering on the signs. When the camera
    // stops, drop the hint for two frames so they are redrawn sharp at the
    // scale they stopped at. See .rasterReset.
    const scene = useRef<HTMLDivElement>(null);
    const settle = useRef<number | undefined>(undefined);
    const redrawWhenStill = () => {
        window.clearTimeout(settle.current);
        settle.current = window.setTimeout(() => {
            const element = scene.current;
            if (!element) return;
            element.classList.add(styles.rasterReset);
            requestAnimationFrame(() =>
                requestAnimationFrame(() =>
                    element.classList.remove(styles.rasterReset)
                )
            );
        }, 150);
    };
    useMotionValueEvent(exS, "change", redrawWhenStill);
    useMotionValueEvent(inS, "change", redrawWhenStill);
    useEffect(() => () => window.clearTimeout(settle.current), []);

    const fog = useMobilePaused<HTMLDivElement>();
    const tumbleweed = useMobilePaused<HTMLDivElement>();
    const lamps = useMobilePaused<HTMLDivElement>();
    const fogLayer = mobileLayers["ext-fog"];

    return (
        <div
            ref={trackRef}
            className={`${styles.exteriorTrack} ${reduceMotion ? styles.noPin : ""}`}
        >
            <div ref={probeRef} className={styles.vhProbe} aria-hidden="true" />
            <motion.div
                ref={scene}
                className={styles.exteriorScene}
                style={{ zIndex: sceneZ, visibility: sceneVisibility }}
            >
                {/* The room, seen through the doorway while the camera moves in. */}
                {!reduceMotion && (
                    <motion.div
                        className={styles.sceneRoom}
                        style={{
                            x: inX,
                            y: inY,
                            scale: inS,
                            visibility: roomVisibility
                        }}
                        aria-hidden="true"
                    >
                        <div ref={lamps} className={styles.sceneRoomInner}>
                            <MobileLayer name="room-base" originY={ROOM_TOP} />
                            {/* The room's lettering, as in MobileLanding. */}
                            <LastYearHeading />
                            <RoomStats />
                            <HackersHeading />
                            <MobileLayer name="room-mid" originY={ROOM_TOP} />
                            {/* same order as the page room: the bartender stands behind the table (room-upper) */}
                            <div
                                style={{
                                    ...layerBox("room-bartender", ROOM_TOP),
                                    clipPath: bartenderClip
                                }}
                            >
                                <motion.div
                                    className={styles.fill}
                                    style={{ y: bartenderY }}
                                >
                                    <MobileLayer name="room-bartender" fill />
                                </motion.div>
                            </div>
                            <MobileLayer name="room-upper" originY={ROOM_TOP} />
                            <MobileLayer
                                name="room-glow-1"
                                originY={ROOM_TOP}
                                className={styles.glow}
                            />
                            <MobileLayer
                                name="room-glow-2"
                                originY={ROOM_TOP}
                                className={styles.glow}
                            />
                            <MobileLayer
                                name="room-lamp-1"
                                originY={ROOM_TOP}
                                className={`${styles.lamp} ${styles.lampOne}`}
                            />
                            <MobileLayer
                                name="room-lamp-2"
                                originY={ROOM_TOP}
                                className={`${styles.lamp} ${styles.lampTwo}`}
                            />
                        </div>
                    </motion.div>
                )}

                <motion.div
                    className={styles.exterior}
                    style={{
                        x: exX,
                        y: exY,
                        scale: exS,
                        opacity: exteriorOpacity,
                        visibility: exteriorVisibility
                    }}
                >
                    <MobileLayer name="ext-sky" priority />

                    <motion.div
                        ref={fog}
                        className={styles.fogWindow}
                        style={{
                            left: cq(fogLayer.x),
                            top: cq(fogLayer.y),
                            width: cq(fogLayer.w),
                            height: cq(fogLayer.h),
                            y: fogY
                        }}
                        aria-hidden="true"
                    >
                        <div className={styles.fogTrack}>
                            {[0, 1].map(i => (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    key={i}
                                    src="/landing/mobile/ext-fog.webp"
                                    alt=""
                                    loading="lazy"
                                    draggable={false}
                                />
                            ))}
                        </div>
                    </motion.div>

                    <h1 id="event-name" className={shared.hidden}>
                        HackIllinois 2027: Forge Your Frontier
                    </h1>
                    <p className={shared.hidden}>
                        February 26th–28th, University of Illinois
                        Urbana-Champaign
                    </p>
                    {mobileSign.boardText.length > 0 && (
                        <p className={shared.hidden}>
                            {[...mobileSign.boardText].reverse().join(": ")}
                        </p>
                    )}
                    <SignGate>
                        <MobileLayer name="ext-sign" priority />
                        <SignBulbs reduceMotion={reduceMotion} />
                        {mobileSign.cta && (
                            <ApplyNow
                                href="/register/general"
                                label={`${mobileSign.ctaText ?? "Apply Now"} for HackIllinois 2027`}
                                trackId="landing_register"
                                style={{
                                    position: "absolute",
                                    zIndex: 3,
                                    left: cq(mobileSign.cta.x),
                                    top: cq(mobileSign.cta.y),
                                    width: cq(mobileSign.cta.w)
                                }}
                            />
                        )}
                        {mobileSign.clock && (
                            <div
                                className={styles.clockBox}
                                style={{
                                    left: cq(mobileSign.clock.x),
                                    top: cq(mobileSign.clock.y),
                                    width: cq(mobileSign.clock.w),
                                    height: cq(mobileSign.clock.h)
                                }}
                            >
                                <MarqueeClock className={styles.clock} />
                            </div>
                        )}
                    </SignGate>

                    <MobileLayer name="ext-desert" />
                    {!reduceMotion && (
                        <div
                            ref={tumbleweed}
                            className={styles.tumbleweedLane}
                            aria-hidden="true"
                        >
                            <div className={styles.tumbleweed}>
                                <div className={styles.tumbleweedHop}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src="/landing/frontier/sequence/tumbleweed.webp"
                                        alt=""
                                        loading="lazy"
                                        draggable={false}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                    <motion.div
                        className={styles.layerBox}
                        style={{
                            y: rocksYcq,
                            scale: rocksScale,
                            transformOrigin: "50% 60%"
                        }}
                    >
                        <MobileLayer name="ext-rocks" />
                    </motion.div>
                    <MobileLayer
                        name="ext-lighting"
                        className={styles.colorDodge}
                    />

                    <motion.div
                        className={styles.front}
                        style={{
                            top: cq(FRONT.y),
                            height: cq(EXT_H - FRONT.y),
                            y: rise,
                            scale: approachScale
                        }}
                    >
                        <div
                            className={styles.porchFill}
                            style={{
                                top: cq(FILL_TOP - FRONT.y),
                                height: cq(EXT_H - FILL_TOP),
                                clipPath: fillHole
                            }}
                        />
                        <MobileLayer name="ext-front" originY={FRONT.y} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src="/landing/mobile/ext-bird.webp"
                            width={108}
                            height={288}
                            alt=""
                            aria-hidden="true"
                            className={styles.bird}
                            style={{
                                left: cq(BIRD.x),
                                top: cq(BIRD.y - FRONT.y),
                                width: cq(BIRD.w),
                                height: cq(BIRD.h)
                            }}
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                        />
                        {doorStates.map((state, i) => (
                            <motion.div
                                key={state}
                                className={styles.door}
                                style={{
                                    left: cq(doorBox.left),
                                    top: cq(doorBox.top - FRONT.y),
                                    width: cq(doorBox.width),
                                    height: cq(doorBox.height),
                                    visibility: doorVisibility[i]
                                }}
                                // Analytics: one door frame is enough to mark.
                                {...(i === 0 &&
                                    trackSection("landing_saloon_door"))}
                            >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={`/landing/frontier/sequence/saloon-doors-${state}.webp`}
                                    alt=""
                                    loading="lazy"
                                    draggable={false}
                                />
                            </motion.div>
                        ))}
                        {/* Lettered over the blank sign (Figma y 1191). */}
                        <h2
                            className={styles.outlawsSign}
                            style={{ top: cq(1191.1 - FRONT.y) }}
                        >
                            <span className={styles.outlawsIntro}>
                                Introducing…
                            </span>{" "}
                            <span className={styles.outlawsName}>
                                HackOutlaws
                            </span>
                        </h2>
                        <Link
                            href="/challenge"
                            className={styles.hotspot}
                            // The "Learn more" plank in ext-front (Figma).
                            style={{
                                left: cq(132.4),
                                top: cq(1344.6 - FRONT.y),
                                width: cq(133.5),
                                height: cq(63.2)
                            }}
                            aria-label="Learn more about HackOutlaws"
                            {...trackClick("landing_saloon_door")}
                        >
                            <span className={styles.learnMore}>Learn more</span>
                        </Link>
                    </motion.div>
                </motion.div>
            </motion.div>
        </div>
    );
}
