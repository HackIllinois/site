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
 */
const Analytics = () => {
    const pathname = usePathname();

    useEffect(() => {
        if (!ANALYTICS_ENABLED) return;

        const onClick = (event: MouseEvent) => {
            const target = event.target;
            if (!(target instanceof Element)) return;
            const marked = target.closest("[data-track]");
            const id = marked?.getAttribute("data-track");
            if (!marked || !id) return;
            track("cta_clicked", {
                cta_id: id as CtaId,
                ...describeDestination(marked.closest("a"))
            });
        };

        // Capture phase: a handler that stops the event must not hide the click.
        document.addEventListener("click", onClick, true);
        return () => document.removeEventListener("click", onClick, true);
    }, []);

    useEffect(() => {
        if (!ANALYTICS_ENABLED || typeof IntersectionObserver === "undefined") {
            return;
        }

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
        // an animation plays; this is not.
        const bandObserver = new IntersectionObserver(onEntries, {
            rootMargin: "-45% 0px -45% 0px"
        });
        // A short section at the very top or bottom of a page cannot reach
        // the middle. It counts when three quarters of it is on screen.
        const visibleObserver = new IntersectionObserver(onEntries, {
            threshold: 0.75
        });
        const observe = (element: Element) => {
            watched.add(element);
            bandObserver.observe(element);
            visibleObserver.observe(element);
        };

        const watch = (root: ParentNode) => {
            if (root instanceof Element && root.matches("[data-section]")) {
                if (!watched.has(root)) observe(root);
            }
            root.querySelectorAll("[data-section]").forEach(element => {
                if (!watched.has(element)) observe(element);
            });
        };
        watch(document);

        // Sections that render later, for example after data loads.
        const domObserver = new MutationObserver(records => {
            for (const record of records) {
                record.addedNodes.forEach(node => {
                    if (node instanceof Element) watch(node);
                });
            }
        });
        domObserver.observe(document.body, { childList: true, subtree: true });

        return () => {
            bandObserver.disconnect();
            visibleObserver.disconnect();
            domObserver.disconnect();
        };
    }, [pathname]);

    return null;
};

export default Analytics;
