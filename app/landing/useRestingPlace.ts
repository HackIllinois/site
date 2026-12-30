"use client";

import { type RefObject, useEffect } from "react";
import { type MotionValue, useMotionValue, useTransform } from "motion/react";

export type RestingPlace = {
    /** Resting top and bottom in page pixels, without the element's own lift. */
    top: number;
    bottom: number;
    /** Screen height in pixels; 0 until the first measure. */
    screen: number;
};

/**
 * Where an element sits on the page when its own transform is undone.
 * Measured once per layout change, so scrolling never reads layout.
 */
export function useRestingPlace(
    ref: RefObject<HTMLElement | null>,
    layoutVersion: MotionValue<number>
) {
    const place = useMotionValue<RestingPlace>({
        top: 0,
        bottom: 0,
        screen: 0
    });

    useEffect(() => {
        const measure = () => {
            const el = ref.current;
            if (!el) return;
            const lift = new DOMMatrix(getComputedStyle(el).transform).m42;
            const box = el.getBoundingClientRect();
            place.set({
                top: box.top + window.scrollY - lift,
                bottom: box.bottom + window.scrollY - lift,
                screen: document.documentElement.clientHeight
            });
        };
        measure();
        return layoutVersion.on("change", measure);
    }, [ref, layoutVersion, place]);

    return place;
}

/**
 * Progress from 0 to 1 as one edge of an element's resting box scrolls from
 * `from` to `to`, both given as a share of the screen height (1 = bottom
 * edge, 0 = top edge). Reads 1 (at rest) until the element is measured, so
 * nothing jumps on the first paint.
 */
export function useScreenProgress(
    place: MotionValue<RestingPlace>,
    scrollY: MotionValue<number>,
    edge: "top" | "bottom",
    from: number,
    to: number
) {
    return useTransform(() => {
        const p = place.get();
        const scroll = scrollY.get();
        if (p.screen <= 0) return 1;
        const at = (p[edge] - scroll) / p.screen;
        return Math.min(1, Math.max(0, (from - at) / (from - to)));
    });
}
