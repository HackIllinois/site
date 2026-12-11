"use client";

import { type RefObject, useRef } from "react";
import {
    motion,
    type MotionValue,
    useMotionValue,
    useReducedMotion,
    useScroll,
    useTransform
} from "motion/react";
import shared from "@/components/Frontier/Frontier.module.scss";
import { socials } from "@/modules/FooterData";
import { trackClick, trackSection } from "@/util/analytics";
import FrontierNewsletter from "./FrontierNewsletter";
import { hand } from "./fonts";
import {
    HowdyLetter,
    QuoteText,
    stats,
    type Testimonial,
    testimonials as copy
} from "./landingCopy";
import MineFaq from "./MineFaq";
import MobileLayer, { cq, layerBox } from "./MobileLayer";
import { mobileLayers } from "./mobileLayers";
import MobileSaloon, { bartenderClip, ROOM_TOP } from "./MobileSaloon";
import styles from "./MobileLanding.module.scss";
import useMobilePaused from "./useMobilePaused";

const base = "/landing/mobile/";
// The character minecart's pieces, in Figma y.
const CART_TOP = 5903;
const CART_BOTTOM = 6521;
const CAVE_WIDTH = 1206;
// Figma y of the top of the cave art (the top of .lower).
const CAVE_TOP = 4660;
const caveBands = [
    { file: "cave-1.webp", y: 0, h: 2653 },
    { file: "cave-2.webp", y: 2651, h: 2653 },
    { file: "cave-3.webp", y: 5302, h: 2651 }
];

// The testimonial boards (Figma: Saloon Background, Group 715, Group 662).
// Text is live and larger than Figma's 10px; each board stretches to fit it.
// `text` is where the quote starts and `signRight` the gap right of the
// signature, both in Figma px inside the board's box.
const boards: {
    board: "room-board-1" | "room-board-2" | "room-board-3";
    text: { x: number; y: number; w: number };
    signRight: number;
}[] = [
    {
        board: "room-board-1",
        text: { x: 39.17, y: 33.17, w: 302.4 },
        signRight: 53.4
    },
    {
        board: "room-board-2",
        text: { x: 38.67, y: 37.77, w: 303.9 },
        signRight: 49.36
    },
    {
        board: "room-board-3",
        text: { x: 37.17, y: 34.67, w: 303.9 },
        signRight: 42.73
    }
];
const testimonials: ((typeof boards)[number] & Testimonial)[] = boards.map(
    (board, i) => ({ ...board, ...copy[i] })
);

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

/** Scroll progress of an element across the screen: 0 entering, 1 leaving. */
function usePassage(ref: RefObject<HTMLElement | null>) {
    return useScroll({ target: ref, offset: ["start end", "end start"] })
        .scrollYProgress;
}

const still = (reduce: boolean, values: string[]) =>
    reduce ? values.map(() => values[1] ?? values[0]) : values;

// The art's border, in Figma px: the nailed corners stay put and the paper
// in between stretches with the text (border-image 9-slice; the art is 3x).
const BOARD_EDGE = 45;

/**
 * A testimonial board: rises into place as it comes up the screen and fades
 * out as it leaves, like the desktop stories.
 */

function TestimonialBoard({
    testimonial: { board, quote, author, text, signRight },
    reduce,
    marksSection = false
}: {
    testimonial: (typeof testimonials)[number];
    reduce: boolean;
    /** Analytics: this board marks the testimonials as viewed. */
    marksSection?: boolean;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const p = usePassage(ref);
    const y = useTransform(
        p,
        [0.05, 0.32, 0.72, 1],
        reduce
            ? ["0cqw", "0cqw", "0cqw", "0cqw"]
            : [cq(46), "0cqw", "0cqw", cq(-26)]
    );
    const opacity = useTransform(
        p,
        [0.05, 0.25, 0.8, 0.97],
        reduce ? [1, 1, 1, 1] : [0, 1, 1, 0]
    );
    const box = mobileLayers[board];
    return (
        <div
            ref={ref}
            className={styles.boardSlot}
            style={{
                left: cq(box.x),
                top: cq(box.y - ROOM_TOP),
                width: cq(box.w)
            }}
            {...(marksSection && trackSection("landing_stories"))}
        >
            <motion.figure
                className={styles.board}
                style={{
                    y,
                    opacity,
                    minHeight: cq(box.h),
                    // The board art without its text (new names, so no cache serves the old
                    // art with the text baked in).
                    borderImageSource: `url(${base}${board.replace("room-", "testimonial-")}.webp)`
                }}
            >
                <blockquote
                    style={{
                        marginTop: cq(text.y - BOARD_EDGE),
                        marginLeft: cq(text.x - BOARD_EDGE),
                        width: cq(text.w)
                    }}
                >
                    <QuoteText quote={quote} />
                </blockquote>
                <figcaption style={{ marginRight: cq(signRight - BOARD_EDGE) }}>
                    {author}
                </figcaption>
            </motion.figure>
        </div>
    );
}

/**
 * The phone layout of the landing page (Figma: Landing / Mobile), animated
 * like the desktop scene: the pinned saloon entrance, the rising bartender
 * and boards, the saloon lighting, the minecarts and the note.
 */
export default function MobileLanding({
    className,
    hashIds = true
}: {
    className?: string;
    /** Whether to emit hash-target ids (#faq/#sponsors/#newsletter). */
    hashIds?: boolean;
}) {
    const reduce = useReducedMotion() ?? false;

    // The bartender rises as he comes up the screen (also used for his copy
    // in the doorway during the entrance).
    const bartenderRef = useRef<HTMLDivElement>(null);
    const bartenderP = usePassage(bartenderRef);
    const bartenderY = useTransform(
        bartenderP,
        [0.05, 0.5],
        still(reduce, [cq(70), "0cqw"])
    ) as MotionValue<string>;

    // Saloon lighting: in as the boards come up, out as the floor leaves.
    const shaderRef = useRef<HTMLDivElement>(null);
    const shaderP = usePassage(shaderRef);
    const shaderOpacity = useTransform(
        shaderP,
        [0.1, 0.3, 0.75, 0.92],
        reduce ? [0.8, 0.8, 0.8, 0.8] : [0, 0.8, 0.8, 0]
    );

    // The first minecart rolls down the rails toward the bottom left, as on
    // desktop: in from the upper right, through its spot, out at the lower
    // left. It uses the desktop's complete cart art.
    const firstCartRef = useRef<HTMLDivElement>(null);
    const firstCartP = usePassage(firstCartRef);
    const firstCartX = useTransform(
        firstCartP,
        [0.05, 0.45, 0.9],
        reduce ? ["0cqw", "0cqw", "0cqw"] : [cq(250), "0cqw", cq(-470)]
    );
    const firstCartY = useTransform(
        firstCartP,
        [0.05, 0.45, 0.9],
        reduce ? ["0cqw", "0cqw", "0cqw"] : [cq(-150), "0cqw", cq(290)]
    );
    const firstCartOpacity = useTransform(
        firstCartP,
        [0.05, 0.15, 0.72, 0.88],
        reduce ? [1, 1, 1, 1] : [0, 1, 1, 0]
    );

    // The note slides up into place (no fade, so the cart never shows through it).
    const noteRef = useRef<HTMLDivElement>(null);
    const noteP = usePassage(noteRef);
    const noteY = useTransform(
        noteP,
        [0.05, 0.35],
        still(reduce, [cq(50), "0cqw"])
    );

    // The characters' minecart rolls in from the top left.
    const cartRef = useRef<HTMLDivElement>(null);
    const cartP = usePassage(cartRef);
    const cartX = useTransform(
        cartP,
        [0.05, 0.42],
        still(reduce, [cq(-300), "0cqw"])
    );
    const cartY = useTransform(
        cartP,
        [0.05, 0.42],
        still(reduce, [cq(-170), "0cqw"])
    );
    const cartOpacity = useTransform(
        cartP,
        [0.05, 0.18],
        reduce ? [1, 1] : [0, 1]
    );

    // Hidden while the entrance is pinned (see MobileSaloon).
    const roomOpacity = useMotionValue(1);

    const lamps = useMobilePaused<HTMLDivElement>();
    const cartLoop = useMobilePaused<HTMLDivElement>();

    return (
        <main
            className={[
                styles.landing,
                hand.variable,
                reduce ? styles.reduced : "",
                className ?? ""
            ].join(" ")}
        >
            <MobileSaloon
                reduceMotion={reduce}
                bartenderY={bartenderY}
                roomOpacity={roomOpacity}
            />

            {/* The saloon room (Figma y 1569 to the FAQ). The entrance hands
                over to it with its top at the top of the screen. */}
            <motion.section
                className={styles.room}
                style={{ opacity: roomOpacity }}
                aria-label="The HackOutlaws saloon"
            >
                <MobileLayer name="room-base" originY={ROOM_TOP} />
                {/* The headings and stats are part of the art; their text comes
                    first so the testimonials read under their heading. */}
                <h2 className={shared.hidden}>Last year we had…</h2>
                <ul className={shared.hidden}>
                    {stats.map(stat => (
                        <li key={stat}>{stat}</li>
                    ))}
                </ul>
                <h2 className={shared.hidden}>Hear from the Hackers</h2>
                <motion.div
                    ref={shaderRef}
                    className={styles.shader}
                    style={{
                        ...layerBox("room-shader", ROOM_TOP),
                        opacity: shaderOpacity
                    }}
                >
                    <MobileLayer name="room-shader" fill />
                </motion.div>
                <MobileLayer name="room-mid" originY={ROOM_TOP} />
                {/* All three boards sit above the tables and silhouettes, so their
                    (taller, live) text is never covered. */}
                <TestimonialBoard
                    testimonial={testimonials[0]}
                    reduce={reduce}
                    marksSection
                />
                <TestimonialBoard
                    testimonial={testimonials[1]}
                    reduce={reduce}
                />
                <TestimonialBoard
                    testimonial={testimonials[2]}
                    reduce={reduce}
                />
                <div
                    ref={bartenderRef}
                    style={{
                        ...layerBox("room-bartender", ROOM_TOP),
                        clipPath: bartenderClip
                    }}
                    {...trackSection("landing_saloon_interior")}
                >
                    <motion.div
                        className={styles.fill}
                        style={{ y: bartenderY }}
                    >
                        <MobileLayer
                            name="room-bartender"
                            fill
                            alt="The HackOutlaws bartender"
                        />
                    </motion.div>
                </div>
                <MobileLayer name="room-upper" originY={ROOM_TOP} />
                <div ref={lamps} className={`${styles.fill} ${styles.lamps}`}>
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

                <section
                    id={hashIds ? "sponsors" : undefined}
                    className={styles.sponsors}
                    aria-labelledby="sponsors-title"
                    tabIndex={-1}
                    {...trackSection("landing_sponsors")}
                >
                    <h2 id="sponsors-title" className={shared.hidden}>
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
            </motion.section>

            <div className={styles.lower}>
                {caveBands.map((band, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        key={band.file}
                        src={`${base}${band.file}`}
                        width={CAVE_WIDTH}
                        height={band.h}
                        alt=""
                        aria-hidden="true"
                        className={styles.band}
                        style={{
                            top: `${(band.y / CAVE_WIDTH) * 100}cqw`,
                            // The last band reaches the bottom, however much
                            // the Howdy note's live text lengthens the page.
                            ...(i === caveBands.length - 1 && {
                                height: `calc(100% - ${(band.y / CAVE_WIDTH) * 100}cqw)`
                            })
                        }}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                    />
                ))}

                <MineFaq
                    styles={styles}
                    id={hashIds ? "faq" : undefined}
                    titleId={hashIds ? "faq-title" : "mobile-faq-title"}
                    answerIdPrefix={hashIds ? "answer" : "mobile-answer"}
                />

                {/* Anchored to the cave area, not the closing section, so opening an
                    FAQ answer (which grows the FAQ) does not push the cart down. */}
                <div
                    ref={firstCartRef}
                    className={styles.firstCart}
                    aria-hidden="true"
                >
                    <motion.div
                        className={styles.fill}
                        style={{
                            x: firstCartX,
                            y: firstCartY,
                            opacity: firstCartOpacity
                        }}
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src="/landing/mobile/first-cart.webp"
                            width={1172}
                            height={1106}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                        />
                    </motion.div>
                </div>

                <div className={styles.closing}>
                    <div
                        ref={noteRef}
                        className={styles.noteSlot}
                        {...trackSection("landing_howdy_note")}
                    >
                        <motion.figure
                            className={styles.note}
                            style={{ y: noteY }}
                        >
                            <HowdyLetter
                                className={styles.letter}
                                greetingClassName={styles.greeting}
                                signoffClassName={styles.signoff}
                            />
                        </motion.figure>
                    </div>

                    {/* Below the note, which grows with its text: the updates move down with it. */}
                    <div className={styles.closingRest}>
                        <section
                            className={styles.updates}
                            aria-labelledby="updates-title"
                        >
                            <h2 id="updates-title">
                                Stay up-to-date with HackIllinois!
                            </h2>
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
                                className={styles.newsletterWrap}
                                {...trackSection("landing_newsletter")}
                            >
                                <FrontierNewsletter
                                    className={styles.newsletter}
                                    fieldClassName={styles.newsletterField}
                                />
                            </div>
                        </section>
                    </div>
                </div>

                <div
                    ref={cartRef}
                    className={styles.cartBox}
                    style={{
                        top: cq(CART_TOP - CAVE_TOP),
                        height: cq(CART_BOTTOM - CART_TOP)
                    }}
                >
                    <motion.div
                        ref={cartLoop}
                        className={styles.fill}
                        style={{
                            x: cartX,
                            y: cartY,
                            opacity: cartOpacity
                        }}
                        role="img"
                        aria-label="Three HackIllinois characters riding in a minecart"
                    >
                        <MobileLayer
                            name="cart-orange"
                            originY={CART_TOP}
                            className={`${styles.cartRider} ${styles.riderOrange}`}
                        />
                        <MobileLayer name="cart-back" originY={CART_TOP} />
                        <MobileLayer
                            name="cart-yellow"
                            originY={CART_TOP}
                            className={`${styles.cartRider} ${styles.riderYellow}`}
                        />
                        <MobileLayer
                            name="cart-blue"
                            originY={CART_TOP}
                            className={`${styles.cartRider} ${styles.riderBlue}`}
                        />
                        <MobileLayer name="cart-front" originY={CART_TOP} />
                    </motion.div>
                </div>
            </div>
        </main>
    );
}
