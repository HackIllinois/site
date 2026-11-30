import Link from "next/link";
import shared from "@/components/Frontier/Frontier.module.scss";
import { socials } from "@/modules/FooterData";
import FrontierNewsletter from "./FrontierNewsletter";
import MarqueeClock from "./MarqueeClock";
import MineFaq from "./MineFaq";
import styles from "./MobileLanding.module.scss";

// The art was flattened from the 402px-wide mobile frame in Figma. The top
// bands are 901px wide and the cave bands 1206px wide; `y` is each band's
// first row in its own image, so y / width * 100 is its top in cqw.
const base = "/landing/mobile/";
const TOP_WIDTH = 901;
const topBands = [
    { file: "top-1.webp", y: 0, h: 1750 },
    { file: "top-2.webp", y: 1748, h: 1750 },
    { file: "top-3.webp", y: 3496, h: 1750 },
    { file: "top-4.webp", y: 5244, h: 1750 },
    { file: "top-5.webp", y: 6992, h: 1750 },
    { file: "top-6.webp", y: 8740, h: 1703 }
];
const CAVE_WIDTH = 1206;
const caveBands = [
    { file: "cave-1.webp", y: 0, h: 2653 },
    { file: "cave-2.webp", y: 2651, h: 2653 },
    { file: "cave-3.webp", y: 5302, h: 2651 }
];

const stats = ["800+ hackers", "80 unique schools", "226 projects"];
const testimonials = [
    {
        quote: "Did the HackVoyagers path this year and the Shark Tank showcase was a different level. Presenting to actual company reps and having to defend your technical decisions on the spot is something you can’t replicate in class. Even though we didn’t take the grand prize, it was the most valuable 36 hours of my undergrad.",
        author: "S.V. | Senior, CS + Statistics"
    },
    {
        quote: "I was nervous going in as a first-year with barely any project experience. HackIllinois made it feel welcoming though. I teamed up with people I met at the team formation event and we built something functional by Sunday morning. Can’t wait to come back next year with more experience.",
        author: "S.L. | Freshman, Computer Science"
    },
    {
        quote: "The John Deere hardware track was the perfect excuse to finally combine software and hardware in a real project. Getting to work with actual components and compete for the Best Hardware Hack was a different experience from your typical app-building hackathon. HackAstra didn’t disappoint.",
        author: "P.S. | Junior, Electrical & Computer Engineering"
    }
];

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

function Band({
    file,
    y,
    h,
    width
}: {
    file: string;
    y: number;
    h: number;
    width: number;
}) {
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={`${base}${file}`}
            width={width}
            height={h}
            alt=""
            aria-hidden="true"
            className={styles.band}
            style={{ top: `${(y / width) * 100}cqw` }}
            loading="lazy"
            decoding="async"
            draggable={false}
        />
    );
}

/**
 * The phone layout of the landing page (Figma: Landing / Mobile). A static
 * stack of the same art as the desktop scroll scene, with the live pieces
 * (register and challenge links, countdown, sponsors, FAQ, socials and
 * newsletter) laid over it.
 */
export default function MobileLanding({ className }: { className?: string }) {
    return (
        <main
            className={
                className ? `${styles.landing} ${className}` : styles.landing
            }
        >
            <section className={styles.top} aria-labelledby="event-name">
                {topBands.map(band => (
                    <Band key={band.file} {...band} width={TOP_WIDTH} />
                ))}

                <h1 id="event-name" className={shared.hidden}>
                    HackIllinois 2027: Forge Your Frontier
                </h1>
                <p className={shared.hidden}>
                    February 26th–28th, University of Illinois Urbana-Champaign
                </p>
                <Link
                    href="/register/general"
                    className={`${styles.hotspot} ${styles.register}`}
                    aria-label="Register for HackIllinois 2027"
                />
                <MarqueeClock className={styles.clock} />

                <h2 className={shared.hidden}>Introducing HackOutlaws</h2>
                <Link
                    href="/challenge"
                    className={`${styles.hotspot} ${styles.learnMore}`}
                    aria-label="Learn more about HackOutlaws"
                />

                <h2 className={shared.hidden}>Last year we had…</h2>
                <ul className={shared.hidden}>
                    {stats.map(stat => (
                        <li key={stat}>{stat}</li>
                    ))}
                </ul>

                <h2 className={shared.hidden}>Hear from the Hackers</h2>
                {testimonials.map(({ quote, author }) => (
                    <figure key={author} className={shared.hidden}>
                        <blockquote>{quote}</blockquote>
                        <figcaption>{author}</figcaption>
                    </figure>
                ))}

                <section
                    id="sponsors"
                    className={styles.sponsors}
                    aria-labelledby="sponsors-title"
                    tabIndex={-1}
                >
                    <h2 id="sponsors-title" className={shared.hidden}>
                        Sponsors
                    </h2>
                    <div className={styles.sponsorsCard}>
                        <p className={styles.sponsorsCardTitle}>Coming Soon!</p>
                        <p className={styles.sponsorsCardCopy}>
                            Our 2027 sponsors will be announced soon. Interested
                            in sponsoring? Reach out at{" "}
                            <a href="mailto:contact@hackillinois.org">
                                contact@hackillinois.org
                            </a>
                            .
                        </p>
                    </div>
                </section>
            </section>

            <div className={styles.lower}>
                {caveBands.map(band => (
                    <Band key={band.file} {...band} width={CAVE_WIDTH} />
                ))}

                <MineFaq styles={styles} />

                <div className={styles.closing}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={`${base}howdy-note.webp`}
                        width={1191}
                        height={1497}
                        alt="Howdy Hackers! HackIllinois has always been powered by passionate people who love creating, problem solving, and making a lasting impact on the community around them. Behind the scenes, our team has been pouring months of creativity and dedication into making this an unforgettable weekend for y’all. We’ve got a whole lot of Midwest heart and plenty of surprises in store. We can’t wait to see y’all build incredible projects and even better memories this February. Saddle up, it’s time to forge your frontier! — The HackIllinois Team"
                        className={styles.howdyNote}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={`${base}minecart.webp`}
                        width={1206}
                        height={1998}
                        alt="Three HackIllinois characters riding in a minecart"
                        className={styles.minecart}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                    />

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
                        >
                            {orderedSocials.map(({ name, url, image }) => (
                                <a key={name} href={url} aria-label={name}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={image} alt="" />
                                </a>
                            ))}
                        </nav>
                        <div id="newsletter" className={styles.newsletterWrap}>
                            <FrontierNewsletter className={styles.newsletter} />
                        </div>
                    </section>
                </div>
            </div>
        </main>
    );
}
