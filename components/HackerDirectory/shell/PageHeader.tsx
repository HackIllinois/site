"use client";

import { ArrowLeft, Moon, Sun, User } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDirectory } from "../DirectoryProvider";
import { useDirectoryTheme } from "./DirectoryShell";
import styles from "./shell.module.scss";

export function PageHeader({
    title,
    subtitle
}: {
    title: string;
    subtitle: string;
}) {
    const pathname = usePathname();
    const { dark, toggle } = useDirectoryTheme();
    const { state } = useDirectory();
    const onDirectory = pathname === "/directory";

    return (
        <header className={styles.header}>
            <div className={styles.headerText}>
                <h1 className={styles.title}>{title}</h1>
                <p className={styles.subtitle}>{subtitle}</p>
            </div>
            {/* Signed out or without access, these buttons lead nowhere, so they wait for the directory to load */}
            {state.status === "ready" && (
                <div className={styles.headerActions}>
                    <button
                        type="button"
                        className={`btn ${styles.iconButton}`}
                        onClick={toggle}
                        aria-pressed={dark}
                        aria-label={
                            dark
                                ? "Switch to light mode"
                                : "Switch to dark mode"
                        }
                        title={dark ? "Light mode" : "Dark mode"}
                    >
                        {dark ? <Sun size={18} /> : <Moon size={18} />}
                    </button>
                    {onDirectory ? (
                        <Link href="/directory/profile" className="btn">
                            <User size={18} />
                            Your profile
                        </Link>
                    ) : (
                        <Link href="/directory" className="btn">
                            <ArrowLeft size={18} />
                            Back to directory
                        </Link>
                    )}
                </div>
            )}
        </header>
    );
}
