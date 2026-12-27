import type { Metadata } from "next";
import Link from "next/link";
import SceneArt from "@/components/Frontier/SceneArt";
import shared from "@/components/Frontier/Frontier.module.scss";
import { trackClick, trackSection } from "@/util/analytics";
import BarDrinks from "./components/BarDrinks";
import CactusAnimation from "./components/CactusAnimation";
import RouletteWheel from "./components/RouletteWheel";
import SaloonMotion from "./components/SaloonMotion";
import TableProps from "./components/TableProps";
import styles from "./track.module.scss";
import pageStyles from "./page.module.scss";

export const metadata: Metadata = {
    title: "HackOutlaws Pro Level",
    description:
        "Join the HackIllinois Pro Level, enter the Saloon Rush coding challenge and compete for the HackOutlaws grand prize."
};

function SaloonArt({
    name,
    phoneName,
    height,
    phoneHeight,
    phoneLargeWidth,
    priority = false
}: {
    name: string;
    phoneName?: string;
    height: number;
    phoneHeight: number;
    /** Width of a sharper `-phone-large` file, for high-density phones. */
    phoneLargeWidth?: number;
    priority?: boolean;
}) {
    const src = "/challenge/saloon/" + name;
    return (
        <SceneArt
            src={src}
            height={height}
            phone={{
                src: `/challenge/saloon/${phoneName ?? name}-phone`,
                width: 402,
                height: phoneHeight,
                largeWidth: phoneLargeWidth
            }}
            priority={priority}
        />
    );
}

// Brass plaque with notched corners and a stud at each end.
function Plaque() {
    return (
        <svg viewBox="0 0 423 59" preserveAspectRatio="none" aria-hidden="true">
            <path
                d="M14 1.5H409A13 15 0 0 0 422 16.5V42.5A13 15 0 0 0 409 57.5H14A13 15 0 0 0 1 42.5V16.5A13 15 0 0 0 14 1.5Z"
                fill="#2d1713"
                stroke="#d39a6c"
                strokeWidth="2"
            />
            <circle cx="28.5" cy="29.5" r="6.5" fill="#d9a04d" />
            <circle cx="394.5" cy="29.5" r="6.5" fill="#d9a04d" />
        </svg>
    );
}

const RED_POCKETS = [
    1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36
];

function RouletteBoard() {
    return (
        <svg
            className={`${styles.rouletteBoard} ${styles.phoneOnly}`}
            viewBox="0 0 232 84"
            aria-hidden="true"
        >
            <path d="M22.6.5H15A14.5 14.5 0 0 0 .5 15V42A14.5 14.5 0 0 0 15 56.5H22.6M22.6.5H231.5V56.5H22.6ZM22.6 19.2H231.5M22.6 37.8H231.5M22.6 56.5V83.5H215.4V56.5M22.6 70H215.4M86.9 56.5V70M151.1 56.5V70M54.7 70V83.5M86.9 70V83.5M119 70V83.5M151.1 70V83.5M183.3 70V83.5" />
            {Array.from({ length: 12 }, (_, column) => (
                <path key={column} d={`M${38.7 + column * 16.07} .5V56.5`} />
            ))}
            {Array.from({ length: 36 }, (_, index) => {
                const number = index + 1;
                const x = 30.6 + Math.floor(index / 3) * 16.07;
                const y = 47.2 - (index % 3) * 18.65;
                const red = RED_POCKETS.includes(number);
                return (
                    <g
                        key={number}
                        transform={`translate(${x} ${y})`}
                        className={red ? styles.redPocket : undefined}
                    >
                        <ellipse rx="7" ry="8" />
                        <text transform="rotate(-90)">{number}</text>
                    </g>
                );
            })}
            <text transform="translate(11.5 28.5) rotate(-90)">0</text>
            <g className={styles.boardBets}>
                {[9.8, 28.5, 47.2].map(y => (
                    <text
                        key={y}
                        className={styles.columnBet}
                        transform={`translate(223.5 ${y}) rotate(-90)`}
                    >
                        2 to 1
                    </text>
                ))}
                <text x="54.7" y="63.3">
                    1st 12
                </text>
                <text x="119" y="63.3">
                    2nd 12
                </text>
                <text x="183.3" y="63.3">
                    3rd 12
                </text>
                <text x="38.6" y="76.8">
                    1 to 18
                </text>
                <text x="70.8" y="76.8">
                    EVEN
                </text>
                <text x="167.2" y="76.8">
                    ODD
                </text>
                <text x="199.4" y="76.8">
                    19 to 36
                </text>
            </g>
            <path
                className={styles.redDiamond}
                d="M96.5 76.8L103 72.5L109.5 76.8L103 81.1Z"
            />
            <path
                className={styles.blackDiamond}
                d="M128.6 76.8L135.1 72.5L141.6 76.8L135.1 81.1Z"
            />
        </svg>
    );
}

export default function ProTrackLanding() {
    return (
        <div className={`${shared.page} ${pageStyles.page}`}>
            <main className={styles.saloon}>
                <SaloonMotion />
                <section
                    className={styles.entrance}
                    {...trackSection("challenge_entrance")}
                >
                    <SaloonArt
                        name="entrance"
                        height={1024}
                        phoneHeight={780}
                        phoneLargeWidth={1206}
                        priority
                    />
                    <TableProps scene="entrance" play="load" />
                    <TableProps scene="entrance-phone" play="load" />
                    <h1>
                        Hack<span>Outlaws</span>
                    </h1>
                    {/* Plain felt over the cut-off plaque in the artwork, so none
                        of it shows around the redrawn plaque's notches. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        className={styles.plaquePatch}
                        src="/challenge/saloon/plaque-patch.webp"
                        alt=""
                        width={435}
                        height={73}
                    />
                    <Link
                        href="#about-outlaws"
                        className={styles.plaque}
                        {...trackClick("challenge_about_anchor")}
                    >
                        <Plaque />
                        <span>HackIllinois Pro Level</span>
                    </Link>
                </section>
                <section
                    className={styles.roulette}
                    id="about-outlaws"
                    {...trackSection("challenge_about")}
                >
                    <SceneArt
                        src="/challenge/saloon/roulette"
                        height={816}
                        largeWidth={2880}
                        phone={{
                            src: "/challenge/saloon/roulette-phone",
                            width: 402,
                            height: 370,
                            largeWidth: 1206
                        }}
                    />
                    <TableProps scene="roulette" play="view" />
                    <TableProps scene="roulette-phone" play="view" />
                    {/* The phone artwork leaves the wheel out: its rim is this
                        image, and RouletteWheel spins on top of it. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        className={styles.wheelRimPhone}
                        src="/challenge/saloon/roulette-wheel/rim-phone.webp"
                        alt=""
                        width={147}
                        height={276}
                        loading="lazy"
                    />
                    <RouletteBoard />
                    <RouletteWheel />
                    <div className={styles.rouletteCopy} data-reveal>
                        <h2>What is HackOutlaws?</h2>
                        <p>
                            HackOutlaws is designed for experienced hackers
                            looking to take on more technically challenging
                            projects, push their skills further, and compete
                            alongside other experienced developers.
                        </p>
                    </div>
                </section>
                <section
                    className={styles.benefits}
                    {...trackSection("challenge_benefits")}
                >
                    <SaloonArt
                        name="benefits-animated"
                        phoneName="benefits"
                        height={1180}
                        phoneHeight={790}
                        phoneLargeWidth={1206}
                    />
                    <CactusAnimation />
                    <div className={styles.menu} data-reveal>
                        <small>The Pro Level Menu</small>
                        <h2>
                            Benefits of
                            <br />
                            Being a<br />
                            HackOutlaw
                        </h2>
                        <dl>
                            <dt>
                                Grand Prize <span>$5000</span>
                            </dt>
                            <dd>Compete for the grand HackOutlaw prize.</dd>
                            <dt>
                                Showcase <span>★</span>
                            </dt>
                            <dd>
                                Present your project in a Shark Tank-inspired
                                showcase.
                            </dd>
                            <dt>
                                Other perks <span>★</span>
                            </dt>
                            <dd>Sign up and find out!</dd>
                        </dl>
                    </div>
                </section>
                <section
                    className={styles.admission}
                    {...trackSection("challenge_admission")}
                >
                    <SaloonArt
                        name="admission"
                        height={1098}
                        phoneHeight={732}
                        phoneLargeWidth={1206}
                    />
                    <div className={styles.menu} data-reveal>
                        <h2>
                            How Do I<br />
                            Become a<br />
                            HackOutlaw?
                        </h2>
                        <p>
                            Choose Pro Level on your{" "}
                            <Link
                                href="/register/general"
                                {...trackClick("challenge_register")}
                            >
                                registration
                            </Link>{" "}
                            and complete the Saloon Rush coding challenge.
                        </p>
                        <p>
                            If you don’t submit the challenge, you’ll still be
                            considered for general admission.
                        </p>
                        <Link
                            className={styles.start}
                            href="/challenge/description"
                            {...trackClick("challenge_start")}
                        >
                            Start Saloon Rush <span aria-hidden="true">→</span>
                        </Link>
                    </div>
                </section>
                <section
                    className={styles.bar}
                    {...trackSection("challenge_bar")}
                >
                    <SaloonArt
                        name="bar"
                        height={1002}
                        phoneHeight={693}
                        phoneLargeWidth={1206}
                    />
                    <div className={styles.paper} aria-hidden="true" />
                    <BarDrinks layout="desktop" />
                    <BarDrinks layout="phone" />
                    <div className={styles.menu} data-reveal>
                        <h2>
                            How are HackOutlaws Different from General
                            Attendees?
                        </h2>
                        <p>
                            HackOutlaws is designed for advanced hackers,
                            fostering a competitive atmosphere for a higher
                            prize pool, while general attendees compete in an
                            environment that supports learning at every level.
                        </p>
                        <p>
                            All attendees can enjoy HackIllinois’ events,
                            workshops, company Q&amp;As, and the Company Expo.
                        </p>
                    </div>
                </section>
            </main>
        </div>
    );
}
