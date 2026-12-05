import type { Hacker, Me, Pace } from "./types";

export type Filters = {
    q: string;
    looking: number[];
    pace: Pace[];
    interests: string[];
};

export const NO_FILTERS: Filters = {
    q: "",
    looking: [],
    pace: [],
    interests: []
};

export function activeFilterCount(f: Filters): number {
    return f.looking.length + f.pace.length + f.interests.length;
}

/** Search covers name, school and interests. Within a group any match counts; across groups all must. */
export function filterHackers(hackers: Hacker[], f: Filters): Hacker[] {
    const q = f.q.trim().toLowerCase();
    return hackers.filter(h => {
        if (q) {
            const haystack = [h.name, h.school ?? "", ...h.interests]
                .join(" ")
                .toLowerCase();
            if (!haystack.includes(q)) return false;
        }
        if (f.looking.length && !f.looking.includes(h.seeking)) return false;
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
    const looking = h.seeking > 0 ? 1 : 0;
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
