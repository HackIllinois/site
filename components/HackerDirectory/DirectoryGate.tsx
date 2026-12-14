"use client";

import type { ReactNode } from "react";
import type { DirectoryData } from "@/util/directory/types";
import { useDirectory } from "./DirectoryProvider";
import { Unavailable } from "./shell/Unavailable";
import styles from "./shell/shell.module.scss";

/** Renders its children once the directory has loaded, and the loading or failure state until then. */
export function DirectoryGate({
    children
}: {
    children: (data: DirectoryData) => ReactNode;
}) {
    const { state } = useDirectory();
    if (state.status === "loading") {
        return (
            <div className={styles.loading} role="status">
                Loading the directory…
            </div>
        );
    }
    if (state.status === "error") return <Unavailable error={state.error} />;
    return <>{children(state.data)}</>;
}
