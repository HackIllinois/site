import type { Hacker, Idea, Me, Pace, Role } from "./types";

export type Filters = {
    q: string;
    /** Only people with the "Looking for teammates" tag. */
    looking: boolean;
    roles: Role[];
    ideas: Idea[];
    pace: Pace[];
    interests: string[];
};

export const NO_FILTERS: Filters = {
    q: "",
    looking: false,
    roles: [],
    ideas: [],
    pace: [],
    interests: []
};

export function activeFilterCount(f: Filters): number {
    return (
        Number(f.looking) +
        f.roles.length +
        f.ideas.length +
        f.pace.length +
        f.interests.length
    );
}

/** Nicknames people search by, keyed by a piece of the school's registration name. */
const SCHOOL_NICKNAMES: [string, string][] = [
    ["University of Illinois at Urbana", "UIUC Illinois U of I UofI"],
    ["University of Illinois at Chicago", "UIC"],
    ["University of Illinois at Springfield", "UIS"]
];

function schoolSearchText(school: string | null): string {
    if (!school) return "";
    const nicknames = SCHOOL_NICKNAMES.filter(([name]) =>
        school.startsWith(name)
    ).map(([, nick]) => nick);
    return [school, ...nicknames].join(" ");
}

/** Lowercase, with punctuation and runs of spaces collapsed, so "Urbana-Champaign" matches "Urbana - Champaign". */
function normalize(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

/** Search covers name, school (and its nicknames) and interests. Within a group any match counts; across groups all must. */
export function filterHackers(hackers: Hacker[], f: Filters): Hacker[] {
    const q = normalize(f.q);
    return hackers.filter(h => {
        if (q) {
            const haystack = normalize(
                [h.name, schoolSearchText(h.school), ...h.interests].join(" ")
            );
            if (!haystack.includes(q)) return false;
        }
        if (f.looking && !h.lookingForTeam) return false;
        if (f.roles.length && !f.roles.some(r => h.roles.includes(r)))
            return false;
        if (f.ideas.length && !(h.idea && f.ideas.includes(h.idea)))
            return false;
        if (f.pace.length && !f.pace.includes(h.pace)) return false;
        if (
            f.interests.length &&
            !f.interests.some(i => h.interests.includes(i))
        )
            return false;
        return true;
    });
}

function matchScore(h: Hacker, me: Me): number {
    const shared = h.interests.filter(i =>
        me.profile.interests.includes(i)
    ).length;
    const samePace = h.pace === me.profile.pace || h.pace === "any" ? 1 : 0;
    const looking = h.lookingForTeam ? 1 : 0;
    return shared * 3 + samePace * 2 + looking * 2;
}

/** Auto-Suggest: the people most worth a look first, given what you wrote. */
export function suggestOrder(hackers: Hacker[], me: Me): Hacker[] {
    return hackers
        .map((h, i) => ({
            h,
            i,
            score: h.relation === "self" ? -1 : matchScore(h, me)
        }))
        .sort((a, b) => b.score - a.score || a.i - b.i)
        .map(x => x.h);
}
