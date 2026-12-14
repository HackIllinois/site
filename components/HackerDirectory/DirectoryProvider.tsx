"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode
} from "react";
import { getDirectory } from "@/util/directory/client";
import { ApiError } from "@/util/directory/errors";
import type { DirectoryData } from "@/util/directory/types";

export type DirectoryState =
    | { status: "loading" }
    | { status: "ready"; data: DirectoryData }
    | { status: "error"; error: ApiError };

type DirectoryContextValue = {
    state: DirectoryState;
    /** Re-reads Adonix after a change. Keeps showing the current data while it loads. */
    refresh: () => Promise<void>;
};

const DirectoryContext = createContext<DirectoryContextValue | null>(null);

/** Loads the directory and your profile once for every /directory page. */
export function DirectoryProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<DirectoryState>({ status: "loading" });

    const refresh = useCallback(async () => {
        try {
            setState({ status: "ready", data: await getDirectory() });
        } catch (e) {
            if (!(e instanceof ApiError)) throw e;
            setState({ status: "error", error: e });
        }
    }, []);

    useEffect(() => {
        refresh();
    }, [refresh]);

    return (
        <DirectoryContext.Provider value={{ state, refresh }}>
            {children}
        </DirectoryContext.Provider>
    );
}

export function useDirectory(): DirectoryContextValue {
    const value = useContext(DirectoryContext);
    if (!value)
        throw new Error("useDirectory must be used inside DirectoryProvider");
    return value;
}
