"use client";

import { prizesEnabled } from "@/app/prizes/availability";
import { trackClick } from "@/util/analytics";
import { canUseDirectory } from "@/util/directory/client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import OutlawsCardsIcon from "./OutlawsCardsIcon";
import styles from "./Navbar.module.scss";

const destinations = [
    ["Sponsors", "/#sponsors"],
    ["FAQ", "/#faq"],
    ["Directory", "/directory"],
    ["Job Board", "/job-board"],
    ["Travel", "/travel"],
    ["Prizes", "/prizes"],
    ["HackOutlaws", "/challenge"]
].filter(([, href]) => href !== "/prizes" || prizesEnabled);

const landingSections = ["sponsors", "faq"];

export default function Navbar() {
    const path = usePathname();
    const [open, setOpen] = useState(false);
    const [activeSection, setActiveSection] = useState<string>();
    // The Directory tab is only for admitted hackers and staff, so it stays hidden until Adonix says yes
    const [showDirectory, setShowDirectory] = useState(false);
    const header = useRef<HTMLElement>(null);
    const toggle = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        setOpen(false);
    }, [path]);

    useEffect(() => {
        let current = true;
        canUseDirectory().then(allowed => {
            if (current) setShowDirectory(allowed);
        });
        return () => {
            current = false;
        };
    }, []);

    useEffect(() => {
        const navbar = header.current;
        if (path !== "/" || !navbar) {
            setActiveSection(undefined);
            return;
        }

        const sections = landingSections
            .map(id => document.getElementById(id))
            .filter(section => section !== null);
        let observer: IntersectionObserver;
        const resize = new ResizeObserver(() => {
            observer?.disconnect();
            const visible = new Set<Element>();
            observer = new IntersectionObserver(
                entries => {
                    for (const { target, intersectionRatio } of entries) {
                        if (intersectionRatio > 0) visible.add(target);
                        else visible.delete(target);
                    }
                    setActiveSection(
                        sections.find(section => visible.has(section))?.id
                    );
                },
                {
                    rootMargin: `-${Math.ceil(navbar.getBoundingClientRect().bottom)}px 0px 0px`,
                    // An edge touching the viewport has zero visible area.
                    threshold: Number.EPSILON
                }
            );
            sections.forEach(section => observer.observe(section));
        });
        resize.observe(navbar);
        return () => {
            resize.disconnect();
            observer?.disconnect();
        };
    }, [path]);

    useEffect(() => {
        if (!open) return;
        const closeOutside = (e: PointerEvent) => {
            if (!header.current?.contains(e.target as Node)) setOpen(false);
        };
        const escape = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOpen(false);
                toggle.current?.focus();
            }
        };
        document.addEventListener("pointerdown", closeOutside);
        document.addEventListener("keydown", escape);
        return () => {
            document.removeEventListener("pointerdown", closeOutside);
            document.removeEventListener("keydown", escape);
        };
    }, [open]);

    return (
        <header ref={header} className={styles.header} data-home={path === "/"}>
            <div className={styles.bar}>
                <Link
                    href="/"
                    aria-label="HackIllinois home"
                    prefetch={false}
                    onClick={() => setOpen(false)}
                    {...trackClick("nav_home")}
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        className={styles.logo}
                        src="/logo.svg"
                        alt=""
                        width="144"
                        height="47"
                    />
                </Link>
                <button
                    ref={toggle}
                    type="button"
                    className={styles.toggle}
                    aria-label={open ? "Close menu" : "Open menu"}
                    aria-controls="frontier-nav"
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                    {...trackClick("nav_menu_toggle")}
                >
                    <span />
                    <span />
                    <span />
                </button>
                <nav
                    id="frontier-nav"
                    aria-label="Main navigation"
                    data-open={open}
                    className={styles.links}
                >
                    {destinations
                        .filter(
                            ([, href]) => href !== "/directory" || showDirectory
                        )
                        .map(([label, href]) => (
                            <Link
                                key={href}
                                href={href}
                                prefetch={false}
                                className={
                                    label === "HackOutlaws"
                                        ? styles.outlawsCta
                                        : undefined
                                }
                                aria-current={
                                    path === href ||
                                    (href === "/directory" &&
                                        path.startsWith("/directory/"))
                                        ? "page"
                                        : path === "/" &&
                                            href === `/#${activeSection}`
                                          ? "location"
                                          : undefined
                                }
                                onClick={() => setOpen(false)}
                                onNavigate={event => {
                                    if (path !== "/" || !href.startsWith("/#"))
                                        return;

                                    const hash = href.slice(1);
                                    const section = document.getElementById(
                                        hash.slice(1)
                                    );
                                    if (!section) return;

                                    event.preventDefault();
                                    if (
                                        window.location.hash !== hash ||
                                        window.location.search
                                    ) {
                                        window.history.pushState(
                                            null,
                                            "",
                                            href
                                        );
                                    }
                                    section.focus({ preventScroll: true });
                                    section.scrollIntoView({
                                        behavior: window.matchMedia(
                                            "(prefers-reduced-motion: reduce)"
                                        ).matches
                                            ? "instant"
                                            : "smooth"
                                    });
                                }}
                                // Analytics id from the destination:
                                // "/job-board" is nav_job_board, "/#faq" is nav_faq.
                                {...trackClick(
                                    `nav_${href.replace(/^\/#?/, "").replace(/-/g, "_")}`
                                )}
                            >
                                {label === "HackOutlaws" ? (
                                    <>
                                        <OutlawsCardsIcon
                                            className={styles.outlawsIcon}
                                        />
                                        <span className={styles.outlawsLabel}>
                                            {label}
                                        </span>
                                    </>
                                ) : (
                                    label
                                )}
                            </Link>
                        ))}
                </nav>
            </div>
            <a
                className={styles.mlhBadge}
                href="https://www.mlh.com/na?utm_source=na-hackathon&utm_medium=TrustBadge&utm_campaign=2027-season&utm_content=black"
                target="_blank"
                rel="noopener noreferrer"
                {...trackClick("nav_mlh_badge")}
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src="/assets/mlh.svg"
                    alt="Major League Hacking 2027 Hackathon Season"
                    width="393"
                    height="688"
                />
            </a>
        </header>
    );
}
