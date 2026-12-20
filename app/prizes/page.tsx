import type { Metadata } from "next";
import { notFound } from "next/navigation";
import shared from "@/components/Frontier/Frontier.module.scss";
import { prizesEnabled } from "./availability";
import styles from "./styles.module.scss";
import { prizeSections } from "./content/prize-data";

export const metadata: Metadata = {
    title: "Prizes | HackIllinois 2027",
    description:
        "Explore sample path, track, company, and extra prizes for HackIllinois. Final prize details will be announced."
};

export default function PrizesPage() {
    if (!prizesEnabled) notFound();

    return (
        <main className={`${shared.page} ${styles.page}`}>
            <section className={styles.hero} aria-labelledby="prizes-title">
                <div className={styles.scene} aria-hidden="true">
                    {/* The covered wagon is separate from the scenery so it can roll past.
                        The rims stay on the body. The spokes turn inside each tire. */}
                    <div className={styles.wagon} data-wagon>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            className={styles.wagonBody}
                            src="/prizes/frontier/motion/wagon-body.webp"
                            alt=""
                            width={670}
                            height={805}
                        />
                        {/* The rim stays on the body. Each opening clips the spokes
                            so a turn cannot swing them onto the sand. */}
                        <span
                            className={`${styles.spokeClip} ${styles.spokeClipLeft}`}
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                className={styles.spoke}
                                src="/prizes/frontier/motion/wheel-0.webp"
                                alt=""
                            />
                        </span>
                        <span
                            className={`${styles.spokeClip} ${styles.spokeClipMiddle}`}
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                className={styles.spoke}
                                src="/prizes/frontier/motion/wheel-1.webp"
                                alt=""
                            />
                        </span>
                        <span
                            className={`${styles.spokeClip} ${styles.spokeClipRight}`}
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                className={styles.spoke}
                                src="/prizes/frontier/motion/wheel-2.webp"
                                alt=""
                            />
                        </span>
                    </div>
                    {/* Same painting as the scene, clipped to the right rock so the
                        wagon can start behind it and roll out onto the trail. */}
                    <div className={styles.rock} />
                </div>
                <div className={styles.signpost}>
                    <p className={styles.cue}>Jump to a prize section</p>
                    <h1 id="prizes-title">Prizes</h1>
                    <nav
                        aria-label="Prize sections"
                        className={styles.navigation}
                    >
                        {prizeSections.map(section => (
                            <a key={section.id} href={`#${section.id}`}>
                                {section.label}
                            </a>
                        ))}
                    </nav>
                </div>
            </section>
            <div className={styles.trail}>
                {prizeSections.map(section => (
                    <section
                        key={section.id}
                        id={section.id}
                        className={styles.section}
                        aria-labelledby={`${section.id}-title`}
                    >
                        <header className={styles.sectionHeading}>
                            <h2 id={`${section.id}-title`} tabIndex={-1}>
                                {section.label} Prizes
                            </h2>
                        </header>
                        <div className={styles.grid}>
                            {section.prizes.map((prize, index) => (
                                <article
                                    key={`${section.id}-${index}`}
                                    className={styles.prize}
                                >
                                    <h3>{prize.title}</h3>
                                    <div className={styles.barrel}>
                                        {/* Static Figma artwork; the prize text remains selectable and readable. */}
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={`/prizes/frontier/barrels/${prize.artwork}.webp`}
                                            alt=""
                                            width={480}
                                            height={438}
                                            loading="lazy"
                                        />
                                        <div
                                            className={styles.rewardSign}
                                            data-prize-sign
                                        >
                                            {prize.rewards.map(reward => (
                                                <p key={reward}>{reward}</p>
                                            ))}
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                ))}
                <a className={styles.backToTop} href="#prizes-title">
                    Back to prize sections ↑
                </a>
            </div>
        </main>
    );
}
