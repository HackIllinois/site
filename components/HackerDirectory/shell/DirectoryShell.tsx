"use client";

import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode
} from "react";
import styles from "./shell.module.scss";

const THEME_KEY = "directoryTheme";

const ThemeContext = createContext<{ dark: boolean; toggle: () => void }>({
    dark: false,
    toggle: () => {}
});

export const useDirectoryTheme = () => useContext(ThemeContext);

/**
 * The directory's frame inside the site. The site navbar is the only nav. Each page header runs
 * under it as a full-bleed hero, like the other site pages, and carries its own actions.
 */
export function DirectoryShell({ children }: { children: ReactNode }) {
    const [dark, setDark] = useState(false);

    useEffect(() => {
        try {
            setDark(localStorage.getItem(THEME_KEY) === "dark");
        } catch {}
    }, []);

    function toggle() {
        const next = !dark;
        setDark(next);
        try {
            localStorage.setItem(THEME_KEY, next ? "dark" : "light");
        } catch {}
    }

    return (
        <ThemeContext.Provider value={{ dark, toggle }}>
            <div className="hd" data-theme={dark ? "dark" : undefined}>
                <main className={styles.main}>{children}</main>
            </div>
        </ThemeContext.Provider>
    );
}
