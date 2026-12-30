import type { ReactNode } from "react";
import {
    SIGN_GATE_ARGS,
    SIGN_GATE_ATTR,
    SIGN_SHOW_CSS,
    revealSign
} from "./signReveal";
import styles from "./SignGate.module.scss";

export function SignGate({ children }: { children: ReactNode }) {
    return (
        <div className={styles.gate} {...{ [SIGN_GATE_ATTR]: "" }}>
            {children}
        </div>
    );
}

export function SignGateScript() {
    const args = SIGN_GATE_ARGS.map(arg => JSON.stringify(arg)).join(", ");
    const script = `(${revealSign.toString()})(${args})`;
    return (
        <>
            <script dangerouslySetInnerHTML={{ __html: script }} />
            <noscript>
                <style>{SIGN_SHOW_CSS}</style>
            </noscript>
        </>
    );
}
