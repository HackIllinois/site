export const SIGN_GATE_ATTR = "data-sign-gate";
export const SIGN_READY_ID = "sign-gate-ready";
export const SIGN_SHOW_CSS = `[${SIGN_GATE_ATTR}] > * { opacity: 1 !important; animation: none !important; }`;

export function revealSign(gateAttr: string, readyId: string, css: string) {
    if (document.getElementById(readyId)) return;
    const images = Array.from(
        document.querySelectorAll<HTMLImageElement>(`[${gateAttr}] img`)
    ).filter(
        // Skip the hidden layout (display: none: no box) and the alternate
        // bulb frame, which is hidden until it flickers on.
        img =>
            img.getBoundingClientRect().width > 0 &&
            getComputedStyle(img).visibility !== "hidden"
    );
    // Wait until each image shows its own file. An eager image starts as an
    // empty data: placeholder that its <picture> source replaces, and
    // decode() fails when that swap cuts its request short, so a failure
    // means "not yet", not "ready": wait for the next load and decode again.
    // A load error reveals the sign anyway (as does the CSS fallback).
    const shown = (img: HTMLImageElement) =>
        new Promise<void>(resolve => {
            const real = () =>
                img.complete &&
                img.naturalWidth > 0 &&
                !!img.currentSrc &&
                !img.currentSrc.startsWith("data:");
            const settle = () => {
                if (!real()) return;
                img.removeEventListener("load", settle);
                img.decode().then(resolve, () => {
                    if (real()) resolve();
                    else img.addEventListener("load", settle);
                });
            };
            img.addEventListener("load", settle);
            img.addEventListener("error", () => resolve(), { once: true });
            settle();
        });
    Promise.all(images.map(shown)).then(() => {
        if (document.getElementById(readyId)) return;
        const style = document.createElement("style");
        style.id = readyId;
        style.textContent = css;
        document.head.appendChild(style);
    });
}

export const SIGN_GATE_ARGS = [
    SIGN_GATE_ATTR,
    SIGN_READY_ID,
    SIGN_SHOW_CSS
] as const;
