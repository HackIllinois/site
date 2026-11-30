"use client";

import { CtaId, SectionId, track } from "@/util/analytics";
import { ANALYTICS_ENABLED } from "@/util/analytics-config";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Where a clicked link goes, without query strings (they can hold personal data). */
function describeDestination(link: HTMLAnchorElement | null): {
    destination?: string;
    outbound: boolean;
} {
    if (!link || !link.href) return { outbound: false };
    try {
        const url = new URL(link.href, window.location.href);
        if (url.protocol === "mailto:") {
            return { destination: "mailto", outbound: true };
        }
        if (url.origin === window.location.origin) {
            return {
                destination: url.pathname + url.hash,
                outbound: false
            };
        }
        return { destination: url.host + url.pathname, outbound: true };
    } catch {
        return { outbound: false };
    }
}

/**
 * Mounted one time in the root layout. It turns two HTML attributes into
 * events, so a page needs no handler code of its own:
 *
 * - `data-track` (from trackClick): a click sends `cta_clicked`.
 * - `data-section` (from trackSection): the first time the element reaches
 *   the middle of the screen, or is mostly on screen, sends `section_viewed`.
 *
 * It renders nothing. Each listener catches its own errors: this component
 * is in the root layout, so an error here must not take the page down.
 */
const Analytics = () => {
    const pathname = usePathname();

    useEffect(() => {
        if (!ANALYTICS_ENABLED) return;

        const onClick = (event: MouseEvent) => {
            try {
                const target = event.target;
                if (!(target instanceof Element)) return;
                const marked = target.closest("[data-track]");
                const id = marked?.getAttribute("data-track");
                if (!marked || !id) return;
                track("cta_clicked", {
                    cta_id: id as CtaId,
                    ...describeDestination(marked.closest("a"))
                });
            } catch {
                // Ignore.
            }
        };

        // Capture phase: a handler that stops the event must not hide the click.
        document.addEventListener("click", onClick, true);
        return () => document.removeEventListener("click", onClick, true);
    }, []);

    useEffect(() => {
        if (!ANALYTICS_ENABLED) return;

        let cleanup = () => {};
        try {
            cleanup = watchSections();
        } catch {
            // An old browser without the observers: no section events.
        }
        return () => cleanup();
    }, [pathname]);

    return null;
};

/** Sends `section_viewed` for the current page. Returns the cleanup function. */
function watchSections(): () => void {
    // One event for each section on each page view.
    const sent = new Set<string>();
    const watched = new WeakSet<Element>();

    const onEntries = (entries: IntersectionObserverEntry[]) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            bandObserver.unobserve(entry.target);
            visibleObserver.unobserve(entry.target);
            const id = entry.target.getAttribute("data-section");
            if (!id || sent.has(id)) continue;
            sent.add(id);
            track("section_viewed", { section: id as SectionId });
        }
    };

    // A section counts as viewed when it crosses the middle tenth of the
    // screen. Scroll percent is wrong on pages that pin the screen while
    // an animation plays; this is not. The browser does this work off the
    // scroll path, so it adds no cost to scrolling.
    const bandObserver = new IntersectionObserver(onEntries, {
        rootMargin: "-45% 0px -45% 0px"
    });
    // A short section at the very top or bottom of a page cannot reach
    // the middle. It counts when three quarters of it is on screen.
    const visibleObserver = new IntersectionObserver(onEntries, {
        threshold: 0.75
    });

    const scan = () => {
        document.querySelectorAll("[data-section]").forEach(element => {
            if (watched.has(element)) return;
            watched.add(element);
            bandObserver.observe(element);
            visibleObserver.observe(element);
        });
    };
    scan();

    // Sections that render later, for example after data loads. However
    // often the page changes, this looks again at most four times a second.
    let timer = 0;
    const domObserver = new MutationObserver(() => {
        if (timer) return;
        timer = window.setTimeout(() => {
            timer = 0;
            try {
                scan();
            } catch {
                // Ignore.
            }
        }, 250);
    });
    domObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
        window.clearTimeout(timer);
        bandObserver.disconnect();
        visibleObserver.disconnect();
        domObserver.disconnect();
    };
}

export default Analytics;
