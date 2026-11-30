// Every registration input wraps itself in an MUI FormControl. While a field
// shows a validation error, MUI marks its label, input or helper text with
// Mui-error (the FormControl root itself gets no class). Reading the rendered
// state, instead of mapping Yup paths to elements, also covers fields whose
// error lives under a different key, like the interest area checkboxes.
const ERROR_SELECTOR = ".Mui-error";
const FIELD_SELECTOR = ".MuiFormControl-root";

const FOCUSABLE_SELECTOR = [
    "input:not([type=hidden]):not([aria-hidden=true])",
    "textarea:not([aria-hidden=true])",
    "button",
    '[role="combobox"]',
    '[tabindex="0"]'
].join(", ");

const isFocusable = (el: HTMLElement) =>
    el.tabIndex >= 0 &&
    !el.hasAttribute("disabled") &&
    el.getClientRects().length > 0;

/**
 * Scrolls to the invalid field closest to the bottom of the page and focuses
 * its first input. Call after the errors have rendered.
 */
export const scrollToLastInvalidField = () => {
    const fields = new Set<HTMLElement>();
    for (const el of document.querySelectorAll(ERROR_SELECTOR)) {
        const field = el.closest<HTMLElement>(FIELD_SELECTOR);
        if (field) fields.add(field);
    }
    let last: HTMLElement | null = null;
    let lastTop = -Infinity;
    // >= so that, on a shared row, the later field in reading order wins.
    for (const field of fields) {
        const top = field.getBoundingClientRect().top;
        if (top >= lastTop) {
            last = field;
            lastTop = top;
        }
    }
    if (!last) return;

    last.scrollIntoView({ behavior: "smooth", block: "center" });
    const target = Array.from(
        last.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
    ).find(isFocusable);
    // preventScroll keeps the focus from cutting the smooth scroll short.
    target?.focus({ preventScroll: true });
};
