"use client";

import Link from "next/link";
import { useState } from "react";
import { track, trackClick, trackSection } from "@/util/analytics";
import pageStyles from "../page.module.scss";
import { prizesEnabled } from "../prizes/availability";

const questions = [
    [
        "Who is eligible to attend?",
        "HackIllinois is open to all current college students and recent graduates (within one year of graduation) who are 18 years of age or older by February 26, 2027. You do not need any prior coding experience — we welcome students of all skill levels! Whether you are a beginner or an experienced hacker, there is a place for you at HackIllinois."
    ],
    [
        "Where is HackIllinois located?",
        "HackIllinois 2027 will be held at the University of Illinois Urbana-Champaign. We’ll share more detailed location and parking information closer to the event."
    ],
    [
        "How do I register?",
        <>
            Head over to our{" "}
            <Link href="/register/general" {...trackClick("faq_link_register")}>
                registration
            </Link>{" "}
            to start your application. If you’re looking for an additional
            challenge, you can also choose to apply for our{" "}
            <Link href="/challenge" {...trackClick("faq_link_challenge")}>
                HackOutlaws
            </Link>{" "}
            and take the coding challenge. We look forward to seeing your
            application!
        </>
    ],

    [
        "Will there be reimbursement?",
        <>
            Yes! HackIllinois will offer only travel reimbursement this year to
            attendees that submit a qualified project. You can view details on
            how to qualify for reimbursement and how much you may be eligible
            for on the{" "}
            <Link href="/travel" {...trackClick("faq_link_travel")}>
                travel reimbursements page
            </Link>
            .
        </>
    ],
    [
        "Will overnight hacking space be provided?",
        "Yes! HackIllinois will provide overnight hacking space for attendees this year. This dedicated space allows you to work on your project throughout the night in a safe environment."
    ],
    [
        "What prizes will be offered this year?",
        prizesEnabled ? (
            <>
                Explore the{" "}
                <Link href="/prizes" {...trackClick("faq_link_prizes")}>
                    prizes page
                </Link>{" "}
                for the event’s awards and tracks.
            </>
        ) : (
            "We're excited to bring you a variety of prizes at HackIllinois 2027! Prize details will be announced closer to the event, so make sure to follow our socials!"
        )
    ],
    [
        "How can I get help during the event?",
        "We will have mentors available during the event to help with anything you need, and there will also be workshops and tech talks for fostering new skillsets! HackIllinois staff will also be available on-site throughout the entire event to answer questions & provide guidance in addition to our online support channels for assistance."
    ],

    [
        "How can I get involved without attending as a hacker?",
        <>
            You can get involved with HackIllinois as a mentor, judge, or
            volunteer! If you’re interested in becoming a mentor or judge, apply
            at{" "}
            <a
                href="https://docs.google.com/forms/d/e/1FAIpQLSdRPTfTBl7s9QzxpE9i3DXcGtvVRW-ZDvLv_i7BAgpqdfpuUQ/viewform"
                target="_blank"
                rel="noopener noreferrer"
                {...trackClick("faq_link_mentor_judge_form")}
            >
                this form
            </a>{" "}
            by January 15th. Volunteer applications will open closer to the
            event, so stay tuned!
        </>
    ]
] as const;

// The class names below must exist in whichever module is passed in.
type FaqStyles = Readonly<Record<string, string>>;

/** `styles` swaps in another layout's classes (the mobile page's). */
export default function MineFaq({
    styles = pageStyles,
    id,
    titleId = "faq-title",
    answerIdPrefix = "answer"
}: {
    styles?: FaqStyles;
    /** Hash target for the section. Omit to suppress the id (avoids duplicates when multiple layouts render). */
    id?: string;
    /** Id for the section heading (aria-labelledby target). */
    titleId?: string;
    /** Prefix for answer control ids, kept unique per layout instance. */
    answerIdPrefix?: string;
}) {
    const [active, setActive] = useState<number | null>(null);

    function item(index: number) {
        const [question, answer] = questions[index];
        const isOpen = active === index;
        const answerId = `${answerIdPrefix}-${index}`;

        return (
            <div key={question} className={styles.faqItem}>
                <h3>
                    <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={answerId}
                        onClick={() => {
                            track("faq_toggled", { index, open: !isOpen });
                            setActive(current =>
                                current === index ? null : index
                            );
                        }}
                    >
                        {question}
                    </button>
                </h3>
                <div
                    id={answerId}
                    className={`${styles.answerReveal} ${isOpen ? styles.answerRevealOpen : ""}`}
                    inert={!isOpen}
                >
                    <div className={styles.answer}>
                        <div className={styles.answerBoard}>
                            <div className={styles.answerPaper}>{answer}</div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const indices = questions.map((_, index) => index);
    const split = Math.ceil(questions.length / 2);

    return (
        <section
            id={id}
            className={styles.questions}
            aria-labelledby={titleId}
            tabIndex={-1}
            {...trackSection("landing_faq")}
        >
            <h2 id={titleId}>FAQ</h2>
            <div className={styles.columns}>
                <div>{indices.slice(0, split).map(item)}</div>
                <div>{indices.slice(split).map(item)}</div>
            </div>
        </section>
    );
}
