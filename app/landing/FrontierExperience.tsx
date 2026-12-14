"use client";

import { Fragment, useEffect, useRef, useSyncExternalStore } from "react";
import {
    motion,
    useMotionValue,
    useReducedMotion,
    useScroll,
    useSpring,
    useTransform
} from "motion/react";
import shared from "@/components/Frontier/Frontier.module.scss";
import ApplyNow from "@/components/ApplyNow/ApplyNow";
import { socials } from "@/modules/FooterData";
import { trackClick, trackSection } from "@/util/analytics";
import FrontierNewsletter from "./FrontierNewsletter";
import { hand } from "./fonts";
import HangingLight from "./HangingLight";
import { HowdyLetter, QuoteText, testimonials } from "./landingCopy";
import MarqueeSign from "./MarqueeSign";
import MineFaq from "./MineFaq";
import { StatFrames } from "./StatFrames";
import RiseIntoView from "./RiseIntoView";
import { useRestingPlace, useScreenProgress } from "./useRestingPlace";
import SaloonEntrance, { clamp01, type SaloonMetrics } from "./SaloonEntrance";
import SequenceImage from "./SequenceImage";
import { sequenceAssets } from "./sequenceAssets";
import BackgroundSlices, {
    desertSlices,
    saloonSlices
} from "./BackgroundSlices";
import usePausedOffscreen from "./usePausedOffscreen";
import styles from "../page.module.scss";
import MobileLanding from "./MobileLanding";
import mobileStyles from "./MobileLanding.module.scss";
import { MOBILE_LAYOUT_QUERY } from "./constants";
import { SignGate } from "./SignGate";
import { SIGN_GATE_ARGS, revealSign } from "./signGate";
import Footer from "@/components/Footer/Footer";

// The page art was laid out on one 1440 x 11799 background; 14.4px = 1cqw.
const LEGACY_HEIGHT = 11799 / 14.4;
// The saloon starts at this row of that background.
const SALOON_ROW = 3335;
const SALOON_TOP = SALOON_ROW / 14.4;
// Smooths scroll-driven motion.
const scrollSpring = { stiffness: 90, damping: 24, mass: 0.42 };
const socialOrder = [
    "Instagram",
    "Facebook",
    "LinkedIn",
    "Github",
    "Email",
    "TikTok"
];
const orderedSocials = socialOrder.flatMap(name =>
    socials.filter(social => social.name === name)
);
// The testimonial tables: the scene art (its board painted blank) and where
// the live-text board sits on it.
const tables = [
    {
        art: "testimonial-table-1",
        place: styles.testimonialOne,
        board: styles.boardOne
    },
    {
        art: "testimonial-table-2",
        place: styles.testimonialTwo,
        board: styles.boardTwo
    },
    {
        art: "testimonial-table-3",
        place: styles.testimonialThree,
        board: styles.boardThree
    }
] as const;

function DesktopFrontier({
    className,
    hashIds = true
}: {
    className?: string;
    /** Whether to emit hash-target ids (#faq/#sponsors/#newsletter). */
    hashIds?: boolean;
}) {
    const canvasRef = useRef<HTMLElement>(null);
    const roomRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<HTMLDivElement>(null);
    const noteRef = useRef<HTMLDivElement>(null);
    const metrics = useRef<SaloonMetrics | null>(null);
    const metricsVersion = useMotionValue(0);
    const reduceMotion = useReducedMotion() ?? false;

    useEffect(() => {
        const canvas = canvasRef.current;
        const track = trackRef.current;
        const scene = sceneRef.current;
        const room = roomRef.current;
        if (!canvas || !track || !scene || !room) return;
        const measure = () => {
            const vh = scene.offsetHeight;
            const pin = track.offsetHeight - vh;
            metrics.current = {
                cq: canvas.clientWidth / 100,
                vh,
                viewport: document.documentElement.clientHeight,
                top: track.offsetTop,
                pin,
                roomOffset: room.offsetTop - track.offsetTop - pin,
                canvasTop: canvas.getBoundingClientRect().top + window.scrollY
            };
            metricsVersion.set(metricsVersion.get() + 1);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(canvas);
        observer.observe(scene);
        return () => observer.disconnect();
    }, [metricsVersion]);

    const { scrollY } = useScroll();
    // Progress through the pinned entrance (0 when it pins, 1 when it lets
    // go) and through its approach (0 when the track's top enters the bottom
    // of the screen, 1 when it reaches the top). Derived from the measured
    // metrics rather than useScroll({ target }), which re-measures the track
    // on every scroll event.
    const pin = useTransform(() => {
        metricsVersion.get();
        const scroll = scrollY.get();
        const m = metrics.current;
        if (!m || m.pin <= 0) return 0;
        return clamp01((scroll - m.canvasTop - m.top) / m.pin);
    });
    const approach = useTransform(() => {
        metricsVersion.get();
        const scroll = scrollY.get();
        const m = metrics.current;
        if (!m || m.viewport <= 0) return 0;
        const start = m.canvasTop + m.top - m.viewport;
        return clamp01((scroll - start) / m.viewport);
    });

    // Every animation below was tuned against the canvas before the saloon
    // entrance was pinned. Map the real scroll back onto that layout: the
    // pinned stretch walks from the track top to the zoom landing point, and
    // everything after it is shifted up by the extra scroll the pin adds.
    const legacyProgress = useTransform(() => {
        // Read every input before any early return so all are tracked.
        metricsVersion.get();
        const scroll = scrollY.get();
        const m = metrics.current;
        if (!m) return 0;
        const y = scroll - m.canvasTop;
        const saloonLanding = SALOON_TOP * m.cq - m.roomOffset;
        let legacyY = y;
        if (y > m.top + m.pin) {
            legacyY = y - (m.top + m.pin - saloonLanding);
        } else if (y > m.top) {
            legacyY = m.top + ((saloonLanding - m.top) * (y - m.top)) / m.pin;
        }
        const scrollable = LEGACY_HEIGHT * m.cq - window.innerHeight;
        return clamp01(legacyY / scrollable);
    });
    const progress = useSpring(legacyProgress, scrollSpring);
    // Same smoothing for art that tracks its own place on screen.
    const smoothScrollY = useSpring(scrollY, scrollSpring);

    const mountainY = useTransform(
        progress,
        [0.06, 0.23],
        reduceMotion ? ["0cqw", "0cqw"] : ["3cqw", "-2cqw"]
    );
    const mountainScale = useTransform(
        progress,
        [0.06, 0.23],
        reduceMotion ? [1, 1] : [1.03, 1]
    );
    const cloudY = useTransform(
        progress,
        [0, 0.2],
        reduceMotion ? ["0cqw", "0cqw"] : ["0cqw", "-4cqw"]
    );
    // Saloon lighting: in once the bartender has scrolled past and the
    // testimonial tables come up; out quickly as the saloon floor leaves.
    const shaderOpacity = useTransform(
        progress,
        [0.385, 0.41, 0.585, 0.6],
        [0, 1, 1, 0]
    );
    const shaderVisibility = useTransform(shaderOpacity, o =>
        o > 0 ? "visible" : "hidden"
    );
    const noteY = useTransform(
        progress,
        [0.8, 0.95],
        reduceMotion ? ["0cqw", "0cqw"] : ["6cqw", "0cqw"]
    );
    const bartenderY = useTransform(
        progress,
        [0.27, 0.43],
        reduceMotion ? ["0cqw", "0cqw"] : ["14cqw", "3cqw"]
    );

    // The first cart starts just off the right edge and leaves off the left,
    // so it needs no fade.
    const firstCartX = useTransform(
        progress,
        // The first leg is slower so the cart eases into view under the FAQ.
        [0.66, 0.75, 0.83],
        reduceMotion ? ["0cqw", "0cqw", "0cqw"] : ["44cqw", "-30cqw", "-128cqw"]
    );
    const firstCartY = useTransform(
        progress,
        [0.66, 0.75, 0.83],
        reduceMotion ? ["0cqw", "0cqw", "0cqw"] : ["-19.4cqw", "13cqw", "56cqw"]
    );
    // The character cart rolls in from off screen as the letter comes up. It
    // sets off when the letter's resting bottom is 1.9 screens down and is at
    // rest while that bottom is still just below the screen (1.15), so with
    // scroll smoothing it looks stopped as the whole letter comes into view.
    const notePlace = useRestingPlace(noteRef, metricsVersion);
    const cartArrived = useScreenProgress(
        notePlace,
        smoothScrollY,
        "bottom",
        1.9,
        1.15
    );
    const characterCartX = useTransform(
        cartArrived,
        [0, 1],
        reduceMotion ? ["0cqw", "0cqw"] : ["-108cqw", "-10cqw"]
    );
    const characterCartY = useTransform(
        cartArrived,
        [0, 1],
        reduceMotion ? ["0cqw", "0cqw"] : ["-39cqw", "10cqw"]
    );

    const clouds = usePausedOffscreen<HTMLDivElement>();
    const lightOne = usePausedOffscreen<HTMLDivElement>();
    const lightTwo = usePausedOffscreen<HTMLDivElement>();
    const cart = usePausedOffscreen<HTMLDivElement>();

    return (
        <main
            className={[styles.landing, hand.variable, className ?? ""].join(
                " "
            )}
        >
            <section
                ref={canvasRef}
                className={styles.motionCanvas}
                aria-labelledby="event-name"
            >
                {/* The desert above the saloon, and the saloon onward
                        (shifted down by the pinned entrance). */}
                <div
                    className={styles.backgroundTop}
                    aria-hidden="true"
                    {...trackSection("landing_marquee")}
                >
                    <BackgroundSlices
                        slices={desertSlices}
                        origin={0}
                        priority
                    />
                </div>
                <div
                    ref={roomRef}
                    className={styles.backgroundBottom}
                    aria-hidden="true"
                >
                    <BackgroundSlices
                        slices={saloonSlices}
                        origin={SALOON_ROW}
                    />
                </div>

                <SignGate>
                    <MarqueeSign>
                        <ApplyNow
                            href="/register/general"
                            label="Apply Now for HackIllinois 2027"
                            className={styles.signApply}
                            trackId="landing_register"
                        />
                    </MarqueeSign>
                </SignGate>

                <div className={styles.navCover} aria-hidden="true" />

                <h1 id="event-name" className={shared.hidden}>
                    HackIllinois 2027: Forge Your Frontier
                </h1>
                <p className={shared.hidden}>
                    February 26th–28th, University of Illinois Urbana-Champaign
                </p>
                <p className={shared.hidden}>
                    Registration Deadlines: Priority: January 15th Regular:
                    January 29th
                </p>

                <motion.div
                    ref={clouds}
                    className={styles.cloudWindow}
                    style={{ y: cloudY }}
                    aria-hidden="true"
                >
                    <div className={styles.cloudTrack}>
                        <SequenceImage name="clouds" sizes="100vw" />
                        <SequenceImage name="clouds" sizes="100vw" />
                    </div>
                </motion.div>

                <SaloonEntrance
                    trackRef={trackRef}
                    sceneRef={sceneRef}
                    pin={pin}
                    approach={approach}
                    metrics={metrics}
                    metricsVersion={metricsVersion}
                    reduceMotion={reduceMotion}
                    mountainY={mountainY}
                    mountainScale={mountainScale}
                    bartenderY={bartenderY}
                />

                <HangingLight ref={lightOne} className={styles.lightOne} />
                <HangingLight ref={lightTwo} className={styles.lightTwo} />

                <h2 className={styles.lastYear}>Last year we had...</h2>
                <StatFrames />

                <motion.div
                    className={styles.bartender}
                    style={{ y: bartenderY }}
                    {...trackSection("landing_saloon_interior")}
                >
                    <SequenceImage name="bartender" sizes="63vw" />
                </motion.div>

                <h2
                    className={styles.hackersHeading}
                    {...trackSection("landing_stories")}
                >
                    Hear from the Hackers
                </h2>
                {testimonials.map(({ quote, author }, i) => {
                    const { art, place, board } = tables[i];
                    const { width, height } = sequenceAssets[art];
                    const rise = {
                        scrollY: smoothScrollY,
                        layoutVersion: metricsVersion,
                        reduceMotion
                    };
                    return (
                        <Fragment key={art}>
                            <RiseIntoView
                                className={`${styles.testimonial} ${place}`}
                                {...rise}
                            >
                                <SequenceImage name={art} sizes="94vw" />
                            </RiseIntoView>
                            {/* The board rises with its table but in a layer above
                                every table, so a board that grows with its text is
                                never covered by the next table's art. */}
                            <RiseIntoView
                                className={`${styles.testimonial} ${styles.boardLayer} ${place}`}
                                {...rise}
                            >
                                <div
                                    style={{
                                        aspectRatio: `${width} / ${height}`
                                    }}
                                />
                                <figure
                                    className={`${styles.storyBoard} ${board}`}
                                >
                                    <blockquote>
                                        <QuoteText quote={quote} />
                                    </blockquote>
                                    <figcaption>{author}</figcaption>
                                </figure>
                            </RiseIntoView>
                        </Fragment>
                    );
                })}

                <motion.div
                    className={styles.saloonShader}
                    style={{
                        opacity: shaderOpacity,
                        visibility: shaderVisibility
                    }}
                    aria-hidden="true"
                />

                <section
                    id={hashIds ? "sponsors" : undefined}
                    className={styles.sponsorsComingSoon}
                    aria-labelledby="desktop-sponsors-title"
                    tabIndex={-1}
                    {...trackSection("landing_sponsors")}
                >
                    <h2
                        id="desktop-sponsors-title"
                        className={styles.sponsorsHeading}
                    >
                        Sponsors
                    </h2>
                    <div className={styles.sponsorsCard}>
                        <p className={styles.sponsorsCardTitle}>Coming Soon!</p>
                        <p className={styles.sponsorsCardCopy}>
                            Our 2027 sponsors will be announced soon. Interested
                            in sponsoring? Reach out at{" "}
                            <a
                                href="mailto:contact@hackillinois.org"
                                {...trackClick("landing_sponsor_contact_email")}
                            >
                                contact@hackillinois.org
                            </a>
                            .
                        </p>
                    </div>
                </section>

                <MineFaq id={hashIds ? "faq" : undefined} />

                <motion.div
                    className={styles.firstMinecart}
                    style={{
                        x: firstCartX,
                        y: firstCartY
                    }}
                    aria-hidden="true"
                >
                    <SequenceImage name="minecart-1" />
                </motion.div>

                <motion.div
                    ref={noteRef}
                    className={styles.howdyNote}
                    style={{ y: noteY }}
                    data-testid="howdy-note"
                    {...trackSection("landing_howdy_note")}
                >
                    <figure className={styles.note}>
                        <HowdyLetter
                            className={styles.letter}
                            greetingClassName={styles.greeting}
                            signoffClassName={styles.signoff}
                        />
                    </figure>
                </motion.div>

                <motion.div
                    ref={cart}
                    className={styles.characterCart}
                    style={{
                        x: characterCartX,
                        y: characterCartY
                    }}
                    role="img"
                    aria-label="Three HackIllinois characters riding in a minecart"
                >
                    <SequenceImage
                        name="minecart-back"
                        className={styles.cartBack}
                    />
                    <div
                        className={`${styles.cartCharacter} ${styles.orangeCharacter}`}
                    >
                        <SequenceImage name="character-orange" />
                    </div>
                    <div
                        className={`${styles.cartCharacter} ${styles.yellowCharacter}`}
                    >
                        <SequenceImage name="character-yellow" />
                    </div>
                    <div
                        className={`${styles.cartCharacter} ${styles.blueCharacter}`}
                    >
                        <SequenceImage name="character-blue" />
                    </div>
                    <SequenceImage
                        name="minecart-front"
                        className={styles.cartFront}
                    />
                </motion.div>
            </section>

            <section
                id="landing-footer-backdrop"
                className={styles.updates}
                aria-labelledby="updates-title"
            >
                <h2 id="updates-title">Stay up-to-date with HackIllinois!</h2>
                <nav
                    className={styles.socialLinks}
                    aria-label="HackIllinois social links"
                    {...trackSection("landing_socials")}
                >
                    {orderedSocials.map(({ name, url }) => (
                        <a
                            key={name}
                            href={url}
                            aria-label={name}
                            {...trackClick(
                                `social_landing_${name.toLowerCase()}`
                            )}
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={`/landing/updates/${name.toLowerCase()}.svg`}
                                alt=""
                            />
                        </a>
                    ))}
                </nav>
                <div
                    id={hashIds ? "newsletter" : undefined}
                    {...trackSection("landing_newsletter")}
                >
                    <FrontierNewsletter />
                </div>
            </section>
        </main>
    );
}

function subscribeToLayout(onChange: () => void) {
    const query = window.matchMedia(MOBILE_LAYOUT_QUERY);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
}

/**
 * The server cannot know the screen width, so it renders both layouts and
 * CSS shows the right one. Once hydrated, only the matching layout stays
 * mounted, so ids such as #faq are unique and the desktop scroll scene does
 * not run on phones.
 */
function useMobileLayout() {
    return useSyncExternalStore<boolean | null>(
        subscribeToLayout,
        () => window.matchMedia(MOBILE_LAYOUT_QUERY).matches,
        () => null
    );
}

export default function FrontierExperience() {
    const mobile = useMobileLayout();
    const handledHashRef = useRef(false);

    useEffect(() => {
        if (mobile !== true || handledHashRef.current) return;
        const hash = window.location.hash.slice(1);
        if (!hash) return;

        handledHashRef.current = true;
        // The browser's native hash scroll can miss on mobile because SSR
        // renders both layouts and the first matching #id belongs to the
        // hidden desktop copy. Wait for layout to settle, then scroll to the
        // visible mobile target.
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                const target = document.getElementById(hash);
                if (target) {
                    target.scrollIntoView({ block: "start" });
                }
            });
        });
    }, [mobile]);

    useEffect(() => revealSign(...SIGN_GATE_ARGS), []);
    return (
        <div className={shared.page}>
            {mobile !== true && (
                <DesktopFrontier
                    className={
                        mobile === null ? mobileStyles.desktopOnly : undefined
                    }
                    hashIds
                />
            )}
            {mobile !== false && (
                <MobileLanding
                    className={
                        mobile === null ? mobileStyles.mobileOnly : undefined
                    }
                    hashIds={mobile !== null}
                />
            )}
            <Footer />
        </div>
    );
}
