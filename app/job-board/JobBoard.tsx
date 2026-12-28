"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import type { JobPosting } from "@/util/types";
import { track } from "@/util/analytics";
import SceneArt from "@/components/Frontier/SceneArt";
import shared from "@/components/Frontier/Frontier.module.scss";
import styles from "./jobs.module.scss";

const pageSize = 8;

function webUrl(value: string) {
    try {
        const url = new URL(value);
        if (url.protocol === "https:" || url.protocol === "http:")
            return url.href;
    } catch {}
    return undefined;
}

function companyInitials(companyName: string) {
    const initials = companyName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0])
        .join("")
        .toUpperCase();

    return initials || "HI";
}

function jobDescription(value: string) {
    const description = value.replace(/^\s*job\s+description:?\s*/i, "").trim();

    return description || "No job description has been provided yet.";
}

function jobLocation(value?: string) {
    return value?.trim() ?? "";
}

function visiblePageIndexes(current: number, total: number) {
    const count = Math.min(4, total);
    const start = Math.min(
        Math.max(current - 1, 0),
        Math.max(total - count, 0)
    );

    return Array.from({ length: count }, (_, index) => start + index);
}

function syncOpenStamp(stamp: HTMLSpanElement | null, scrollTop: number) {
    if (!stamp) return;

    stamp.style.setProperty("--open-scroll-offset", `${-scrollTop}px`);
    stamp.style.setProperty(
        "--open-scroll-opacity",
        `${Math.max(0, 0.9 - scrollTop / 50)}`
    );
}

function CompanyLogo({ job }: { job: JobPosting }) {
    const logo = webUrl(job.logoUrl);
    const [failed, setFailed] = useState(false);

    if (!logo || failed) {
        return (
            <span
                className={styles.logoPlaceholder}
                aria-label={`${job.companyName} logo placeholder`}
            >
                <span>{companyInitials(job.companyName)}</span>
                <small>Company logo</small>
            </span>
        );
    }

    return (
        <Image
            unoptimized
            src={logo}
            loading="lazy"
            width="220"
            height="140"
            alt={`${job.companyName} logo`}
            onError={() => setFailed(true)}
        />
    );
}

export default function JobBoard({ jobs }: { jobs: JobPosting[] | null }) {
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(0);
    const [selected, setSelected] = useState<JobPosting | null>(null);
    const [detailsScrollable, setDetailsScrollable] = useState(false);
    const [detailsAtEnd, setDetailsAtEnd] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    const detailsScroll = useRef<HTMLDivElement>(null);
    const openStamp = useRef<HTMLSpanElement>(null);
    const router = useRouter();
    const search = query.trim().toLowerCase();
    const filtered = (jobs ?? []).filter(job =>
        [job.companyName, job.jobTitle, job.jobDescription, job.location ?? ""]
            .join(" ")
            .toLowerCase()
            .includes(search)
    );
    const pages = Math.ceil(filtered.length / pageSize);
    const current = Math.min(page, Math.max(0, pages - 1));
    const pageOptions = visiblePageIndexes(current, pages);
    const applicationUrl = selected
        ? webUrl(selected.applicationUrl)
        : undefined;
    const selectedLocation = selected ? jobLocation(selected.location) : "";
    const description = selected ? jobDescription(selected.jobDescription) : "";

    // Analytics: one event when the visitor stops typing in the search box for
    // a second. It sends the number of results, never the search text.
    const resultCount = jobs ? filtered.length : null;
    useEffect(() => {
        if (resultCount === null || !query.trim()) return;
        const timer = window.setTimeout(
            () => track("job_search_used", { result_count: resultCount }),
            1000
        );
        return () => window.clearTimeout(timer);
    }, [query, resultCount]);

    useEffect(() => {
        const scroller = detailsScroll.current;
        if (!selected || !scroller) {
            setDetailsScrollable(false);
            setDetailsAtEnd(false);
            return;
        }

        const updateScrollState = () => {
            const remaining =
                scroller.scrollHeight -
                scroller.scrollTop -
                scroller.clientHeight;
            setDetailsScrollable(
                scroller.scrollHeight > scroller.clientHeight + 2
            );
            setDetailsAtEnd(remaining <= 2);
            syncOpenStamp(openStamp.current, scroller.scrollTop);
        };

        scroller.scrollTop = 0;
        updateScrollState();
        const observer = new ResizeObserver(updateScrollState);
        observer.observe(scroller);

        return () => observer.disconnect();
    }, [selected]);

    return (
        <main className={styles.room}>
            <SceneArt
                src="/job-board/jobs-room"
                height={1410}
                phone={{
                    src: "/job-board/jobs-room-mobile",
                    width: 402,
                    height: 1544,
                    format: "webp"
                }}
                priority
            />
            <Image
                className={styles.titleSign}
                src="/job-board/title-sign.webp"
                width={1100}
                height={599}
                alt=""
                aria-hidden="true"
                priority
                unoptimized
            />
            <div className={styles.lighting} aria-hidden="true">
                {[styles.lightHaloLeft, styles.lightHaloRight].map(side => (
                    <span key={side} className={`${styles.lightHalo} ${side}`}>
                        <Image
                            className={styles.lightGlow}
                            src="/job-board/light-glow.png"
                            width={495}
                            height={496}
                            alt=""
                        />
                        <Image
                            className={styles.lightCore}
                            src="/job-board/light-core.png"
                            width={142}
                            height={164}
                            alt=""
                        />
                    </span>
                ))}
            </div>
            <h1 className={shared.hidden}>Job Board</h1>
            <div className={styles.board}>
                <div className={styles.searchRow}>
                    <div className={styles.search}>
                        <label className={styles.searchField}>
                            <svg
                                className={styles.searchFieldBg}
                                viewBox="0 0 736 53"
                                preserveAspectRatio="none"
                                aria-hidden="true"
                            >
                                <defs>
                                    <clipPath id="job-search-field-clip">
                                        <path d="M0 0 H710 L736 26.5 L710 53 H0 L42 26.5 Z" />
                                    </clipPath>
                                </defs>
                                <g clipPath="url(#job-search-field-clip)">
                                    <rect
                                        width="736"
                                        height="53"
                                        fill="#5F3320"
                                    />
                                    <path
                                        d="M0 4 H710 L736 30.5 L710 57 H0 L42 30.5 Z"
                                        fill="#E7CFA0"
                                    />
                                </g>
                            </svg>
                            <svg
                                className={styles.searchIcon}
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                            >
                                <circle
                                    cx="10.5"
                                    cy="10.5"
                                    r="6.5"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                />
                                <path
                                    d="M15.5 15.5L20 20"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                />
                            </svg>
                            <span className={shared.hidden}>
                                Search job postings
                            </span>
                            {/* The hint is smaller than the typed text. A native
                                placeholder would sit on the typed text's baseline,
                                below the icon, so it is drawn centred over the box. */}
                            <span className={styles.searchInput}>
                                <input
                                    type="search"
                                    value={query}
                                    onChange={e => {
                                        setQuery(e.target.value);
                                        setPage(0);
                                    }}
                                    aria-describedby="job-search-hint"
                                />
                                <span
                                    id="job-search-hint"
                                    className={styles.searchHint}
                                    hidden={query !== ""}
                                >
                                    Search role or company…
                                </span>
                            </span>
                        </label>
                    </div>
                    {jobs && (
                        <span className={styles.searchCount} aria-live="polite">
                            {filtered.length}{" "}
                            {filtered.length === 1 ? "Posting" : "Postings"}{" "}
                            Found
                        </span>
                    )}
                </div>
                {!jobs ? (
                    <div className={styles.message}>
                        <p>Job postings couldn’t be loaded.</p>
                        <button type="button" onClick={() => router.refresh()}>
                            Try again
                        </button>
                    </div>
                ) : filtered.length === 0 ? (
                    <p role="status" className={styles.message}>
                        {search
                            ? "No jobs match your search."
                            : "No open positions right now. Keep an eye out for new postings!"}
                    </p>
                ) : (
                    <ul className={styles.grid}>
                        {filtered
                            .slice(current * pageSize, (current + 1) * pageSize)
                            .map(job => {
                                const location = jobLocation(job.location);
                                return (
                                    <li key={job._id}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                track("job_opened", {
                                                    job_id: job._id,
                                                    company: job.companyName
                                                });
                                                setDetailsAtEnd(false);
                                                setSelected(job);
                                                dialog.current?.showModal();
                                            }}
                                        >
                                            <strong
                                                className={styles.cardCompany}
                                            >
                                                {job.companyName}
                                            </strong>
                                            <span className={styles.jobTitle}>
                                                {job.jobTitle}
                                            </span>
                                            <span className={styles.cardLogo}>
                                                <CompanyLogo job={job} />
                                            </span>
                                            <span
                                                className={styles.cardLocation}
                                                aria-hidden={
                                                    !location || undefined
                                                }
                                            >
                                                {location}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                    </ul>
                )}
                {pages > 1 && (
                    <nav
                        className={styles.pages}
                        aria-label="Job listing pages"
                    >
                        <div className={styles.pageRow}>
                            <button
                                className={`${styles.pageArrow} ${styles.pagePrevious}`}
                                type="button"
                                disabled={current === 0}
                                onClick={() => {
                                    track("job_page_changed", {
                                        page: current
                                    });
                                    setPage(current - 1);
                                }}
                            >
                                <span className={shared.hidden}>
                                    Previous page
                                </span>
                            </button>
                            <span
                                className={styles.pageNumbers}
                                aria-live="polite"
                            >
                                {pageOptions.map(pageIndex => (
                                    <button
                                        key={pageIndex}
                                        type="button"
                                        className={
                                            pageIndex === current
                                                ? styles.currentPage
                                                : undefined
                                        }
                                        aria-current={
                                            pageIndex === current
                                                ? "page"
                                                : undefined
                                        }
                                        aria-label={`Page ${pageIndex + 1}`}
                                        onClick={() => {
                                            if (pageIndex !== current) {
                                                track("job_page_changed", {
                                                    page: pageIndex + 1
                                                });
                                            }
                                            setPage(pageIndex);
                                        }}
                                    >
                                        {pageIndex + 1}
                                    </button>
                                ))}
                            </span>
                            <button
                                className={`${styles.pageArrow} ${styles.pageNext}`}
                                type="button"
                                disabled={current === pages - 1}
                                onClick={() => {
                                    track("job_page_changed", {
                                        page: current + 2
                                    });
                                    setPage(current + 1);
                                }}
                            >
                                <span className={shared.hidden}>Next page</span>
                            </button>
                        </div>
                    </nav>
                )}
            </div>
            <dialog
                ref={dialog}
                className={styles.detail}
                aria-labelledby="job-title"
                onClose={() => setSelected(null)}
                onClick={event => {
                    if (event.target === dialog.current) dialog.current.close();
                }}
            >
                {selected && (
                    <>
                        <article>
                            <Image
                                className={styles.detailTack}
                                src="/job-board/thumbtack.png"
                                width={126}
                                height={143}
                                alt=""
                                aria-hidden="true"
                            />
                            <button
                                type="button"
                                className={styles.close}
                                aria-label="Close job details"
                                onClick={() => dialog.current?.close()}
                            >
                                ×
                            </button>

                            <header className={styles.detailHeader}>
                                <h2 id="job-title">{selected.jobTitle}</h2>
                                <p className={styles.company}>
                                    {selected.companyName}
                                </p>
                            </header>

                            <span ref={openStamp} className={styles.openStamp}>
                                <span aria-hidden="true">★ ★ ★</span>
                                OPEN
                                <span aria-hidden="true">★ ★ ★</span>
                            </span>

                            <div className={styles.detailGrid}>
                                <div className={styles.logoFrame}>
                                    <span className={styles.tack} />
                                    <span className={styles.tack} />
                                    <span className={styles.tack} />
                                    <span className={styles.tack} />
                                    <CompanyLogo
                                        key={selected._id}
                                        job={selected}
                                    />
                                </div>

                                <div className={styles.detailCopy}>
                                    <div
                                        ref={detailsScroll}
                                        className={`${styles.detailScroll} ${
                                            detailsScrollable && !detailsAtEnd
                                                ? styles.detailScrollFaded
                                                : ""
                                        }`}
                                        tabIndex={0}
                                        aria-label={
                                            selectedLocation
                                                ? "Job location and description"
                                                : "Job description"
                                        }
                                        onScroll={event => {
                                            const scroller =
                                                event.currentTarget;
                                            const remaining =
                                                scroller.scrollHeight -
                                                scroller.scrollTop -
                                                scroller.clientHeight;
                                            setDetailsAtEnd(remaining <= 2);
                                            syncOpenStamp(
                                                openStamp.current,
                                                scroller.scrollTop
                                            );
                                        }}
                                    >
                                        {selectedLocation && (
                                            <>
                                                <h3>Location</h3>
                                                <p className={styles.location}>
                                                    {selectedLocation}
                                                </p>
                                            </>
                                        )}
                                        <h3>Job Description</h3>
                                        <p className={styles.description}>
                                            {description}
                                        </p>
                                    </div>
                                    {detailsScrollable && !detailsAtEnd && (
                                        <div
                                            className={styles.scrollFade}
                                            aria-hidden="true"
                                        />
                                    )}
                                </div>
                            </div>

                            {applicationUrl ? (
                                <a
                                    className={styles.apply}
                                    href={applicationUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() =>
                                        track("job_apply_clicked", {
                                            job_id: selected._id,
                                            company: selected.companyName
                                        })
                                    }
                                >
                                    <Image
                                        src="/job-board/apply-button.png"
                                        fill
                                        sizes="(max-width: 700px) 220px, 311px"
                                        alt=""
                                    />
                                    <span className={shared.hidden}>
                                        Apply for {selected.jobTitle}
                                    </span>
                                </a>
                            ) : (
                                <span
                                    className={`${styles.apply} ${styles.applyUnavailable}`}
                                    aria-label="Application link not available"
                                >
                                    <Image
                                        src="/job-board/apply-button.png"
                                        fill
                                        sizes="(max-width: 700px) 220px, 311px"
                                        alt=""
                                    />
                                </span>
                            )}
                        </article>
                        <p className={styles.dismissHint}>
                            Click outside the poster or press Esc to exit
                        </p>
                    </>
                )}
            </dialog>
        </main>
    );
}
