import { useEffect, useRef } from "react";
import styles from "./MobileLanding.module.scss";

/**
 * The mobile page's version of usePausedOffscreen: adds `.paused` (see
 * MobileLanding.module.scss) while the element is well off screen, so its
 * looping CSS animations stop. Toggled on the element directly, so nothing
 * re-renders.
 */
export default function useMobilePaused<T extends Element>() {
    const ref = useRef<T>(null);
    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        element.classList.add(styles.paused);
        const observer = new IntersectionObserver(
            ([entry]) =>
                element.classList.toggle(styles.paused, !entry.isIntersecting),
            { rootMargin: "25% 0px" }
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, []);
    return ref;
}
