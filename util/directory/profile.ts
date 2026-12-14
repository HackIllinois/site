import { IDEAS, ROLES } from "./constants";
import type { Idea, Profile, ProfileUpdate, Role } from "./types";

/** The labels Adonix uses in a 422 `missing` list. The form uses them to point at the right field. */
export const MISSING = {
    name: "display name",
    role: "at least one role",
    skill: "at least one skill",
    interest: "at least one interest",
    contact: "one way to reach you"
} as const;

/** What still has to be filled in before a profile can be published. Mirrors Adonix's check. */
export function missingFields(p: Profile): string[] {
    const missing: string[] = [];
    if (!p.name.trim()) missing.push(MISSING.name);
    if (p.roles.length === 0) missing.push(MISSING.role);
    if (!p.skills.some(s => s.trim())) missing.push(MISSING.skill);
    if (p.interests.length === 0) missing.push(MISSING.interest);
    if (
        !p.contact.email.trim() &&
        !p.contact.slack &&
        !p.contact.linkedin &&
        !p.contact.discord &&
        !p.contact.x
    ) {
        missing.push(MISSING.contact);
    }
    return missing;
}

export const isAvatar = (headshot: string | null): headshot is string =>
    !!headshot && /^\/avatars\/[\w-]+\.(svg|png)$/.test(headshot);

/** An uploaded photo, as opposed to a preset avatar. Adonix serves it as a signed S3 url. */
export const isPhoto = (headshot: string | null): headshot is string =>
    !!headshot && !isAvatar(headshot);

/**
 * The form's Profile in the shape PATCH /directory/me/ accepts. The headshot is never sent: photos
 * go through the upload routes, and a preset avatar goes as `avatar`.
 */
export function toProfileUpdate(p: Profile): ProfileUpdate {
    return {
        name: p.name.trim(),
        pronouns: p.pronouns.map(x => x.trim()).filter(Boolean),
        avatar: isAvatar(p.headshot) ? p.headshot : null,
        caption: p.caption,
        prompt: p.prompt,
        promptAnswer: p.promptAnswer,
        skills: p.skills.slice(0, 3).map(s => s.trim()),
        interests: p.interests.map(i => i.trim()).filter(Boolean),
        why: p.why,
        roles: p.roles,
        idea: p.idea,
        lookingForTeam: p.lookingForTeam,
        seeking: p.lookingForTeam ? p.seeking : null,
        pace: p.pace,
        lookingFor: p.lookingFor,
        contact: p.contact
    };
}

/** Accepts a pasted URL or a bare handle. Never returns anything but an https LinkedIn link. */
export function linkedinHref(value: string): string | null {
    const v = value.trim();
    if (!v) return null;
    const match = v.match(/linkedin\.com\/in\/([\w%-]+)/i);
    if (match) return `https://www.linkedin.com/in/${match[1]}`;
    if (/^[\w%-]+$/.test(v)) return `https://www.linkedin.com/in/${v}`;
    return null;
}

export function xHref(value: string): string | null {
    const v = value.trim().replace(/^@/, "");
    const match = v.match(/(?:x|twitter)\.com\/(\w+)/i);
    if (match) return `https://x.com/${match[1]}`;
    if (/^\w+$/.test(v)) return `https://x.com/${v}`;
    return null;
}

/** A mailto link with a starter subject line, or null if the address doesn't look like one. */
export function mailtoHref(email: string): string | null {
    const v = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return null;
    return `mailto:${v}?subject=${encodeURIComponent("Teaming up at HackIllinois")}`;
}

/** Registration's study levels, shortened for a card. Unknown values pass through. */
const LEVELS: Record<string, string> = {
    "Undergraduate University (3+ year)": "Undergrad",
    "Undergraduate University (2 year - community college or similar)":
        "Community college",
    "Graduate University (Masters, Professional, Doctoral, etc)": "Grad",
    "Secondary / High School": "High school",
    "Code School / Bootcamp": "Bootcamp",
    "Other Vocational / Trade Program or Apprenticeship": "Trade program",
    "Post Doctorate": "Postdoc",
    "I'm not currently a student": "Not a student",
    Other: "Other"
};

export function levelLabel(education: string | null): string | null {
    if (!education) return null;
    return LEVELS[education] ?? education;
}

/** "University of Illinois Urbana-Champaign • Undergrad", or whichever half exists. */
export function schoolingLine(school: string | null, education: string | null) {
    return [school, levelLabel(education)].filter(Boolean).join(" • ");
}

/** "Looking for 2 teammates", "Looking for teammates" or "Not looking for teammates". */
export function lookingLabel(
    lookingForTeam: boolean,
    seeking: number | null
): string {
    if (!lookingForTeam) return "Not looking for teammates";
    if (!seeking) return "Looking for teammates";
    return `Looking for ${seeking} teammate${seeking === 1 ? "" : "s"}`;
}

export function roleLabel(role: Role): string {
    return ROLES.find(r => r.value === role)?.label ?? role;
}

export function ideaLabel(idea: Idea | null): string | null {
    return IDEAS.find(i => i.value === idea)?.label ?? null;
}

/** Roles worth calling out on a card. Plain hackers are the default, so "Hacker" alone isn't shown. */
export function notableRoles(roles: Role[]): Role[] {
    return roles.filter(r => r !== "hacker");
}

const KNOWN_MISSING: string[] = Object.values(MISSING);

/** The fields from a 422 that are still missing after the hacker's edits. Labels we don't know stay until the next save. */
export function stillMissing(serverMissing: string[], p: Profile): string[] {
    const local = missingFields(p);
    return serverMissing.filter(
        m => !KNOWN_MISSING.includes(m) || local.includes(m)
    );
}
