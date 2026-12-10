"use client";

import { CaretDown } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { IDEAS, INTERESTS, PACES, ROLES } from "@/util/directory/constants";
import type { Filters } from "@/util/directory/filter";
import type { Idea, Pace, Role } from "@/util/directory/types";
import styles from "./directory.module.scss";

function toggle<T>(list: T[], value: T): T[] {
    return list.includes(value)
        ? list.filter(v => v !== value)
        : [...list, value];
}

function Section({
    title,
    count,
    children
}: {
    title: string;
    count: number;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(count > 0);
    return (
        <div className={styles.filterSection}>
            <button
                type="button"
                className={styles.filterHead}
                aria-expanded={open}
                onClick={() => setOpen(!open)}
            >
                <span>
                    {title}
                    {count > 0 && (
                        <span className={styles.filterCount}>{count}</span>
                    )}
                </span>
                <CaretDown
                    size={14}
                    weight="bold"
                    className={open ? styles.caretOpen : styles.caret}
                />
            </button>
            {open && <div className={styles.filterBody}>{children}</div>}
        </div>
    );
}

function Check({
    label,
    checked,
    onChange
}: {
    label: string;
    checked: boolean;
    onChange: () => void;
}) {
    return (
        <label className={styles.check}>
            <input type="checkbox" checked={checked} onChange={onChange} />
            {label}
        </label>
    );
}

type Props = {
    filters: Filters;
    onChange: (f: Filters) => void;
    onClear: () => void;
};

export function FilterPanel({ filters, onChange, onClear }: Props) {
    return (
        <aside className={styles.filters} aria-label="Filters">
            <Section title="Team" count={Number(filters.looking)}>
                <Check
                    label="Looking for teammates"
                    checked={filters.looking}
                    onChange={() =>
                        onChange({ ...filters, looking: !filters.looking })
                    }
                />
            </Section>
            <Section title="Role" count={filters.roles.length}>
                {ROLES.map(o => (
                    <Check
                        key={o.value}
                        label={o.label}
                        checked={filters.roles.includes(o.value)}
                        onChange={() =>
                            onChange({
                                ...filters,
                                roles: toggle<Role>(filters.roles, o.value)
                            })
                        }
                    />
                ))}
            </Section>
            <Section title="Project idea" count={filters.ideas.length}>
                {IDEAS.map(o => (
                    <Check
                        key={o.value}
                        label={o.label}
                        checked={filters.ideas.includes(o.value)}
                        onChange={() =>
                            onChange({
                                ...filters,
                                ideas: toggle<Idea>(filters.ideas, o.value)
                            })
                        }
                    />
                ))}
            </Section>
            <Section title="Weekend pace" count={filters.pace.length}>
                {PACES.map(o => (
                    <Check
                        key={o.value}
                        label={o.label}
                        checked={filters.pace.includes(o.value)}
                        onChange={() =>
                            onChange({
                                ...filters,
                                pace: toggle<Pace>(filters.pace, o.value)
                            })
                        }
                    />
                ))}
            </Section>
            <Section title="Project interests" count={filters.interests.length}>
                {INTERESTS.map(i => (
                    <Check
                        key={i}
                        label={i}
                        checked={filters.interests.includes(i)}
                        onChange={() =>
                            onChange({
                                ...filters,
                                interests: toggle(filters.interests, i)
                            })
                        }
                    />
                ))}
            </Section>
            <button
                type="button"
                className={`btn btn-sm ${styles.clear}`}
                onClick={onClear}
            >
                Clear all filters
            </button>
        </aside>
    );
}
