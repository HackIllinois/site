"use client";

import { Compass, Funnel, Info, MagnifyingGlass } from "@phosphor-icons/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import {
    activeFilterCount,
    filterHackers,
    NO_FILTERS,
    suggestOrder,
    type Filters
} from "@/util/directory/filter";
import type { DirectoryData, Pace } from "@/util/directory/types";
import { FilterPanel } from "./FilterPanel";
import { HackerCard } from "./HackerCard";
import { ProfileModal } from "./ProfileModal";
import styles from "./directory.module.scss";

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

function readUrl(params: URLSearchParams): Filters {
    return {
        q: params.get("q") ?? "",
        looking: list(params.get("looking")).map(Number),
        pace: list(params.get("pace")) as Pace[],
        interests: list(params.get("interests"))
    };
}

function writeUrl(f: Filters, suggest: boolean, hacker: string | null): string {
    const p = new URLSearchParams();
    if (f.q) p.set("q", f.q);
    if (f.looking.length) p.set("looking", f.looking.join(","));
    if (f.pace.length) p.set("pace", f.pace.join(","));
    if (f.interests.length) p.set("interests", f.interests.join(","));
    if (suggest) p.set("suggest", "1");
    if (hacker) p.set("hacker", hacker);
    const s = p.toString();
    return s ? `/directory?${s}` : "/directory";
}

/** Cards slide to their new spots on discrete changes. Typing in search stays instant. */
function transition(update: () => void) {
    // The repo's TypeScript lib predates the View Transitions API.
    const doc = document as Document & {
        startViewTransition?: (cb: () => void) => unknown;
    };
    if (!doc.startViewTransition) return update();
    doc.startViewTransition(() => flushSync(update));
}

export function DirectoryClient({ data }: { data: DirectoryData }) {
    const params = useSearchParams();
    const [filters, setFilters] = useState(() =>
        readUrl(new URLSearchParams(params))
    );
    const [suggest, setSuggest] = useState(params.get("suggest") === "1");
    const [showFilters, setShowFilters] = useState(true);

    const openId = params.get("hacker");
    const { me } = data;
    const canSuggest = me.profile.interests.length > 0;

    const results = useMemo(() => {
        const matched = filterHackers(data.hackers, filters);
        return suggest && canSuggest ? suggestOrder(matched, me) : matched;
    }, [data.hackers, filters, suggest, canSuggest, me]);

    const openHacker = data.hackers.find(h => h.id === openId) ?? null;
    const count = activeFilterCount(filters);

    function apply(next: Filters, nextSuggest = suggest, animate = true) {
        const run = () => {
            setFilters(next);
            setSuggest(nextSuggest);
        };
        window.history.replaceState(
            null,
            "",
            writeUrl(next, nextSuggest, openId)
        );
        if (animate) transition(run);
        else run();
    }

    function openProfile(e: MouseEvent<HTMLAnchorElement>, id: string) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        window.history.pushState(null, "", writeUrl(filters, suggest, id));
    }

    function closeProfile() {
        window.history.pushState(null, "", writeUrl(filters, suggest, null));
    }

    const notListed = me.status !== "published";

    return (
        <div className={styles.page}>
            {notListed && (
                <div className={`banner ${styles.notice}`}>
                    <Info size={18} weight="fill" />
                    <div className="banner-body">
                        You can browse, but other hackers can’t find you yet.{" "}
                        <Link href="/directory/profile" className="btn-link">
                            {me.status === "draft"
                                ? "Publish your profile"
                                : "Create a profile"}
                        </Link>
                    </div>
                </div>
            )}

            <div className={styles.toolbar}>
                <label className={styles.search}>
                    <MagnifyingGlass size={16} className={styles.searchIcon} />
                    <span className="sr-only">Search hackers</span>
                    <input
                        className="input"
                        type="search"
                        placeholder="Search names, schools or interests"
                        value={filters.q}
                        onChange={e =>
                            apply(
                                { ...filters, q: e.target.value },
                                suggest,
                                false
                            )
                        }
                    />
                </label>
                <div className={styles.actions}>
                    <button
                        type="button"
                        className="btn"
                        aria-expanded={showFilters}
                        data-active={showFilters || undefined}
                        onClick={() => setShowFilters(!showFilters)}
                    >
                        Filters
                        {count > 0 ? (
                            <span className={styles.filterCount}>{count}</span>
                        ) : (
                            <Funnel size={16} />
                        )}
                    </button>
                    <div className={styles.suggestWrap}>
                        <button
                            type="button"
                            className={styles.suggest}
                            aria-pressed={suggest}
                            disabled={!canSuggest}
                            onClick={() => apply(filters, !suggest)}
                        >
                            <Compass
                                size={16}
                                weight={suggest ? "fill" : "regular"}
                            />
                            Auto-Suggest
                        </button>
                        <div role="tooltip" className={styles.tooltip}>
                            {canSuggest
                                ? "Puts hackers who share your interests and pace, and are still looking, first"
                                : "Add interests to your profile to see your best matches first"}
                        </div>
                    </div>
                </div>
            </div>

            <div className={showFilters ? styles.bodyWithFilters : styles.body}>
                {results.length > 0 ? (
                    <div className={styles.grid}>
                        {results.map(h => (
                            <HackerCard
                                key={h.id}
                                hacker={h}
                                href={writeUrl(filters, suggest, h.id)}
                                onOpen={e => openProfile(e, h.id)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className={styles.empty}>
                        <div className={styles.emptyTitle}>
                            No hackers match that
                        </div>
                        <p>
                            Try fewer filters, or search for an interest instead
                            of a name.
                        </p>
                        <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => apply(NO_FILTERS)}
                        >
                            Clear search and filters
                        </button>
                    </div>
                )}
                {showFilters && (
                    <FilterPanel
                        filters={filters}
                        onChange={f => apply(f)}
                        onClear={() => apply({ ...NO_FILTERS, q: filters.q })}
                    />
                )}
            </div>

            <ProfileModal hacker={openHacker} onClose={closeProfile} />
        </div>
    );
}
