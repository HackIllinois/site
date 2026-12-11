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
    Promise.all(images.map(img => img.decode().catch(() => {}))).then(() => {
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
