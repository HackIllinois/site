"use client";

import {
    DiscordLogo,
    EnvelopeSimple,
    LinkedinLogo,
    XLogo
} from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { Headshot } from "@/components/HackerDirectory/ui/Headshot";
import { PaceIcons } from "@/components/HackerDirectory/ui/PaceIcons";
import { TeamBadge } from "@/components/HackerDirectory/ui/TeamBadge";
import {
    linkedinHref,
    mailtoHref,
    schoolingLine,
    ideaLabel,
    lookingLabel,
    roleLabel,
    xHref
} from "@/util/directory/profile";
import type { Profile, Relation } from "@/util/directory/types";
import styles from "./profile.module.scss";

function Row({ label, children }: { label: string; children: ReactNode }) {
    return (
        <>
            <dt className={styles.rowLabel}>{label}</dt>
            <dd className={styles.rowValue}>{children}</dd>
        </>
    );
}

function Socials({ profile }: { profile: Profile }) {
    const [copied, setCopied] = useState(false);
    const li = linkedinHref(profile.contact.linkedin);
    const x = xHref(profile.contact.x);
    const discord = profile.contact.discord;

    async function copyDiscord() {
        await navigator.clipboard?.writeText(discord);
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
    }

    return (
        <div className={styles.socials}>
            {li && (
                <a
                    href={li}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label="LinkedIn"
                    title="LinkedIn"
                >
                    <LinkedinLogo size={20} weight="fill" />
                </a>
            )}
            {discord && (
                <button
                    type="button"
                    onClick={copyDiscord}
                    aria-label={`Copy Discord tag ${discord}`}
                    title={copied ? "Copied" : `Discord: ${discord}`}
                >
                    <DiscordLogo size={20} weight="fill" />
                </button>
            )}
            {x && (
                <a
                    href={x}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label="X"
                    title="X"
                >
                    <XLogo size={20} weight="bold" />
                </a>
            )}
        </div>
    );
}

function EmailButton({ name, email }: { name: string; email: string }) {
    const href = mailtoHref(email);
    const first = name.trim().split(/\s+/)[0] || "them";
    if (!href) {
        return (
            <button type="button" className={`btn ${styles.contact}`} disabled>
                No email listed
            </button>
        );
    }
    return (
        <>
            <a className={`btn btn-primary ${styles.contact}`} href={href}>
                <EnvelopeSimple size={18} weight="bold" />
                Email {first}
            </a>
            <div className={styles.email}>{email.trim()}</div>
        </>
    );
}

const CONNECTION_NOTE: Partial<Record<Relation, string>> = {
    teammate: "You've both added each other",
    pending: "Waiting on them to add you back",
    incoming: "They added you. Add them back from your profile to connect"
};

type Props = {
    profile: Profile;
    relation: Relation;
    /** From registration. Shown as a School row when known. */
    school?: string | null;
    education?: string | null;
    inModal?: boolean;
    /** Banner above the name on Your Profile. */
    top?: ReactNode;
    /** Buttons under the details on Your Profile. */
    actions?: ReactNode;
};

/** The profile layout, shared by the directory modal, Your Profile and the RSVP preview. */
export function ProfileView({
    profile,
    relation,
    school = null,
    education = null,
    inModal,
    top,
    actions
}: Props) {
    const skills = profile.skills.filter(s => s.trim());
    const note = inModal ? CONNECTION_NOTE[relation] : undefined;
    const pronouns = profile.pronouns.join(", ");

    return (
        <div className={inModal ? styles.layoutModal : styles.layout}>
            <div className={styles.details}>
                {top}
                <div className={styles.nameRow}>
                    <h2 className={styles.bigName}>
                        {profile.name || "Your name"}
                    </h2>
                    <div className={styles.pace}>
                        <span>Weekend pace</span>
                        <PaceIcons pace={profile.pace} />
                    </div>
                </div>

                {profile.promptAnswer && (
                    <div className={styles.callout}>
                        <div className={styles.calloutTitle}>
                            {profile.prompt}
                        </div>
                        <div className={styles.calloutBody}>
                            “{profile.promptAnswer}”
                        </div>
                    </div>
                )}

                <dl className={styles.rows}>
                    {(school || education) && (
                        <Row label="School">
                            {schoolingLine(school, education)}
                        </Row>
                    )}
                    {skills.length > 0 && (
                        <Row label="Skills">
                            <ol className={styles.skills}>
                                {skills.map((skill, i) => (
                                    <li key={i}>
                                        <span className={styles.skillNum}>
                                            {i + 1}
                                        </span>
                                        {skill}
                                    </li>
                                ))}
                            </ol>
                        </Row>
                    )}
                    {profile.interests.length > 0 && (
                        <Row label="Interests">
                            <div className={styles.chips}>
                                {profile.interests.map(i => (
                                    <span key={i} className="chip chip-off">
                                        {i}
                                    </span>
                                ))}
                            </div>
                        </Row>
                    )}
                    {profile.why && (
                        <Row label="Why I'm here">{profile.why}</Row>
                    )}
                    {profile.lookingFor && (
                        <Row label="Looking for">{profile.lookingFor}</Row>
                    )}
                    {profile.roles.length > 0 && (
                        <Row label="Role">
                            {profile.roles.map(roleLabel).join(", ")}
                        </Row>
                    )}
                    {profile.idea && (
                        <Row label="Project idea">
                            {ideaLabel(profile.idea)}
                        </Row>
                    )}
                    <Row label="Team">
                        {lookingLabel(profile.lookingForTeam, profile.seeking)}
                    </Row>
                </dl>

                {actions && <div className={styles.actions}>{actions}</div>}
            </div>

            <div className={styles.aside}>
                <div className={styles.photo}>
                    <Headshot src={profile.headshot} name={profile.name} />
                    {profile.caption && (
                        <span className={styles.caption}>
                            {profile.caption}
                        </span>
                    )}
                </div>
                <div className={styles.idRow}>
                    <div className={styles.idName}>
                        {profile.name || "Your name"}
                    </div>
                    <div className={styles.badgeWrap}>
                        {note && <div className={styles.note}>{note}</div>}
                        <TeamBadge
                            lookingForTeam={profile.lookingForTeam}
                            seeking={profile.seeking}
                            relation={relation}
                            long
                        />
                    </div>
                </div>
                <div className={styles.idRow}>
                    <div className={styles.pronouns}>{pronouns}</div>
                    <Socials profile={profile} />
                </div>
                {relation !== "self" && inModal && (
                    <EmailButton
                        name={profile.name}
                        email={profile.contact.email}
                    />
                )}
            </div>
        </div>
    );
}
