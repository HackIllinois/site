"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import {
    motion,
    useMotionValue,
    useReducedMotion,
    useScroll,
    useSpring,
    useTransform
} from "motion/react";
import shared from "@/components/Frontier/Frontier.module.scss";
import SceneArt from "@/components/Frontier/SceneArt";
import { socials } from "@/modules/FooterData";
import FrontierNewsletter from "./FrontierNewsletter";
import MarqueeClock from "./MarqueeClock";
import MarqueeSign from "./MarqueeSign";
import MineFaq from "./MineFaq";
import SaloonEntrance, { clamp01, type SaloonMetrics } from "./SaloonEntrance";
import SequenceImage from "./SequenceImage";
import SaloonStats from "./SaloonStats";
import BackgroundSlices, {
    desertSlices,
    saloonSlices
} from "./BackgroundSlices";
import usePausedOffscreen from "./usePausedOffscreen";
import styles from "../page.module.scss";

// The page art was laid out on one 1440 x 11799 background; 14.4px = 1cqw.
const LEGACY_HEIGHT = 11799 / 14.4;
// The saloon starts at this row of that background.
const SALOON_ROW = 3335;
const SALOON_TOP = SALOON_ROW / 14.4;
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

const testimonials = [
    {
        quote: "Did the HackVoyagers path this year and the Shark Tank showcase was a different level. Presenting to actual company reps and having to defend your technical decisions on the spot is something you can't replicate in class. Even though we didn't take the grand prize, it was the most valuable 36 hours of my undergrad.",
        attribution: "S.V. | Senior, CS + Statistics"
    },
    {
        quote: "I was nervous going in as a first-year with barely any project experience. HackIllinois made it feel welcoming though. I teamed up with people I met at the team formation event and we built something functional by Sunday morning. Can't wait to come back next year with more experience.",
        attribution: "S.L. | Freshman, Computer Science"
    },
    {
        quote: "The John Deere hardware track was the perfect excuse to finally combine software and hardware in a real project. Getting to work with actual components and compete for the Best Hardware Hack was a different experience from your typical app-building hackathon. HackAstra didn't disappoint.",
        attribution: "P.S. | Junior, Electrical & Computer Engineering"
    }
];

export default function FrontierExperience() {
    const canvasRef = useRef<HTMLElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<HTMLDivElement>(null);
    const mineRef = useRef<HTMLElement>(null);
    const metrics = useRef<SaloonMetrics | null>(null);
    const metricsVersion = useMotionValue(0);
    const reduceMotion = useReducedMotion() ?? false;

    useEffect(() => {
        const canvas = canvasRef.current;
        const track = trackRef.current;
        const scene = sceneRef.current;
        if (!canvas || !track || !scene) return;
        const measure = () => {
            const vh = scene.offsetHeight;
            metrics.current = {
                cq: canvas.clientWidth / 100,
                vh,
                viewport: document.documentElement.clientHeight,
                top: track.offsetTop,
                artTop: parseFloat(getComputedStyle(track).top),
                pin: track.offsetHeight - vh,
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
    // pinned stretch walks from the track top to the saloon top, and
    // everything after it is shifted up by the extra scroll the pin adds.
    const legacyProgress = useTransform(() => {
        // Read every input before any early return so all are tracked.
        metricsVersion.get();
        const scroll = scrollY.get();
        const m = metrics.current;
        if (!m) return 0;
        const y = scroll - m.canvasTop;
        const saloonTop = SALOON_TOP * m.cq;
        let legacyY = y;
        if (y > m.top + m.pin) {
            legacyY = y - (m.top + m.pin - saloonTop);
        } else if (y > m.top) {
            legacyY = m.top + ((saloonTop - m.top) * (y - m.top)) / m.pin;
        }
        const scrollable = LEGACY_HEIGHT * m.cq - window.innerHeight;
        return clamp01(legacyY / scrollable);
    });
    const progress = useSpring(legacyProgress, {
        stiffness: 90,
        damping: 24,
        mass: 0.42
    });

    const mountainY = useTransform(
        progress,
        [0.06, 0.23],
        reduceMotion ? ["0cqw", "0cqw"] : ["5cqw", "-8cqw"]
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
    const bartenderY = useTransform(
        progress,
        [0.27, 0.43],
        reduceMotion ? ["0cqw", "0cqw"] : ["14cqw", "3cqw"]
    );

    const { scrollYProgress: mineProgress } = useScroll({
        target: mineRef,
        offset: ["start end", "center center"]
    });
    const firstCartX = useTransform(
        mineProgress,
        [0, 1],
        reduceMotion ? ["0cqw", "0cqw"] : ["28cqw", "-115cqw"]
    );
    const firstCartY = useTransform(
        mineProgress,
        [0, 1],
        reduceMotion ? ["0cqw", "0cqw"] : ["-10cqw", "42cqw"]
    );
    const characterCartX = useTransform(
        mineProgress,
        [0.35, 1],
        reduceMotion ? ["0cqw", "0cqw"] : ["30cqw", "0cqw"]
    );

    const clouds = usePausedOffscreen<HTMLDivElement>();
    const lightOne = usePausedOffscreen<HTMLDivElement>();
    const lightTwo = usePausedOffscreen<HTMLDivElement>();
    const cart = usePausedOffscreen<HTMLDivElement>();

    return (
        <div className={shared.page}>
            <main className={styles.landing}>
                <section
                    ref={canvasRef}
                    className={styles.motionCanvas}
                    aria-labelledby="event-name"
                >
                    {/* The desert above the saloon, and the saloon onward
                        (shifted down by the pinned entrance). */}
                    <div className={styles.backgroundTop} aria-hidden="true">
                        <BackgroundSlices
                            slices={desertSlices}
                            origin={0}
                            priority
                        />
                    </div>
                    <div className={styles.backgroundBottom} aria-hidden="true">
                        <BackgroundSlices
                            slices={saloonSlices}
                            origin={SALOON_ROW}
                        />
                    </div>

                    <MarqueeSign>
                        <h1 id="event-name" className={styles.eventName}>
                            HackIllinois
                        </h1>
                        <Link
                            href="/register/general"
                            className={styles.registerHotspot}
                            aria-label="Register for HackIllinois 2027"
                        >
                            Register
                        </Link>
                        <MarqueeClock />
                        <p className={styles.eventDetails}>
                            <span>February 26–28, 2027</span>
                            <span>University of Illinois Urbana-Champaign</span>
                        </p>
                    </MarqueeSign>

                    <div className={styles.navCover} aria-hidden="true" />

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

                    <div
                        ref={lightOne}
                        className={`${styles.hangingLight} ${styles.lightOne}`}
                        aria-hidden="true"
                    >
                        <SequenceImage name="hanging-light" />
                    </div>
                    <div
                        ref={lightTwo}
                        className={`${styles.hangingLight} ${styles.lightTwo}`}
                        aria-hidden="true"
                    >
                        <SequenceImage name="hanging-light" />
                    </div>

                    <section
                        className={styles.gallery}
                        aria-labelledby="last-year"
                    >
                        <SaloonStats headingId="last-year" />
                        <motion.div
                            className={styles.bartender}
                            style={{ y: bartenderY }}
                            aria-hidden="true"
                        >
                            <SequenceImage name="bartender" sizes="63vw" />
                        </motion.div>
                    </section>

                    <section
                        className={styles.stories}
                        aria-labelledby="hackers-heading"
                    >
                        <SceneArt
                            src="/landing/frontier/stories"
                            height={2056}
                            phone={{
                                src: "/landing/frontier/stories-phone",
                                width: 850,
                                height: 826
                            }}
                        />
                        <motion.div
                            className={styles.saloonShader}
                            style={{
                                opacity: shaderOpacity,
                                visibility: shaderVisibility
                            }}
                            aria-hidden="true"
                        />
                        <h2
                            id="hackers-heading"
                            className={styles.hackersHeading}
                        >
                            Hear from the Hackers
                        </h2>
                        {testimonials.map(({ quote, attribution }) => (
                            <figure
                                key={attribution}
                                className={styles.testimonial}
                            >
                                <blockquote>
                                    <p>{quote}</p>
                                </blockquote>
                                <figcaption>{attribution}</figcaption>
                            </figure>
                        ))}
                    </section>

                    <section
                        className={styles.sponsorsComingSoon}
                        id="sponsors"
                        tabIndex={-1}
                        aria-labelledby="sponsors-heading"
                    >
                        <h2 id="sponsors-heading">Sponsors</h2>
                        <div className={styles.sponsorsCard}>
                            <p className={styles.sponsorsCardTitle}>
                                Coming Soon!
                            </p>
                            <p className={styles.sponsorsCardCopy}>
                                Our 2027 sponsors will be announced soon.
                                Interested in sponsoring? Reach out at{" "}
                                <a href="mailto:contact@hackillinois.org">
                                    contact@hackillinois.org
                                </a>
                                .
                            </p>
                        </div>
                    </section>

                    <div className={styles.mine}>
                        <SceneArt src="/landing/frontier/mine" height={1690} />
                        <MineFaq />

                        <section
                            className={styles.mineFarewell}
                            ref={mineRef}
                            aria-labelledby="howdy-heading"
                        >
                            <motion.div
                                className={styles.firstMinecart}
                                style={{ x: firstCartX, y: firstCartY }}
                                aria-hidden="true"
                            >
                                <SequenceImage name="minecart-1" />
                            </motion.div>

                            <div className={styles.howdyNote}>
                                <h2 id="howdy-heading">Howdy Hackers!</h2>
                                <p>
                                    HackIllinois has always been powered by
                                    passionate people who love creating, problem
                                    solving, and making a lasting impact on the
                                    community around them. Behind the scenes,
                                    our team has been pouring months of
                                    creativity and dedication into making this
                                    an unforgettable weekend for y’all.
                                </p>
                                <p>
                                    We’ve got a whole lot of Midwest heart and
                                    plenty of surprises in store. We can’t wait
                                    to see y’all build incredible projects and
                                    even better memories this February.
                                </p>
                                <p>
                                    Saddle up, it’s time to{" "}
                                    <strong>forge your frontier!</strong>
                                </p>
                                <p>– The HackIllinois Team</p>
                            </div>

                            <motion.div
                                ref={cart}
                                className={styles.characterCart}
                                style={{ x: characterCartX }}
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
                    </div>

                    <section
                        className={styles.landingUpdates}
                        aria-labelledby="updates-heading"
                    >
                        <h2 id="updates-heading">
                            Stay up-to-date with HackIllinois!
                        </h2>
                        <nav
                            className={styles.socialHotspots}
                            aria-label="HackIllinois social links"
                        >
                            {orderedSocials.map(({ name, url, image }) => (
                                <a key={name} href={url} aria-label={name}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={image}
                                        alt=""
                                        width={24}
                                        height={24}
                                    />
                                </a>
                            ))}
                        </nav>
                        <div
                            className={styles.newsletterOverlay}
                            id="newsletter"
                        >
                            <FrontierNewsletter />
                        </div>
                    </section>
                </section>
            </main>
        </div>
    );
}
