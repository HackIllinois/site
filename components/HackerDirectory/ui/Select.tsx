"use client";

import { CaretDown } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import styles from "./select.module.scss";

type Option<T> = { value: T; label: string };

type Props<T> = {
    value: T | null;
    options: Option<T>[];
    placeholder: string;
    onChange: (value: T) => void;
    label?: string;
};

export function Select<T extends string | number | null>({
    value,
    options,
    placeholder,
    onChange,
    label
}: Props<T>) {
    const [open, setOpen] = useState(false);
    const selectedIndex = options.findIndex(o => o.value === value);
    const [active, setActive] = useState(0);
    const root = useRef<HTMLDivElement>(null);
    const listId = useId();

    useEffect(() => {
        if (!open) return;
        const close = (e: PointerEvent) => {
            if (!root.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", close);
        return () => document.removeEventListener("pointerdown", close);
    }, [open]);

    function show() {
        setActive(Math.max(0, selectedIndex));
        setOpen(true);
    }

    function pick(i: number) {
        onChange(options[i].value);
        setOpen(false);
    }

    function onKey(e: KeyboardEvent) {
        if (!open) {
            if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
                e.preventDefault();
                show();
            }
            return;
        }
        if (e.key === "ArrowDown")
            setActive(a => Math.min(options.length - 1, a + 1));
        else if (e.key === "ArrowUp") setActive(a => Math.max(0, a - 1));
        else if (e.key === "Enter" || e.key === " ") pick(active);
        else if (e.key === "Escape") setOpen(false);
        else return;
        e.preventDefault();
    }

    return (
        <div className={styles.root} ref={root} data-open={open || undefined}>
            <button
                type="button"
                role="combobox"
                aria-label={label}
                aria-expanded={open}
                aria-controls={listId}
                aria-activedescendant={open ? `${listId}-${active}` : undefined}
                className={styles.trigger}
                onClick={() => (open ? setOpen(false) : show())}
                onKeyDown={onKey}
            >
                <span data-placeholder={selectedIndex < 0 || undefined}>
                    {selectedIndex >= 0
                        ? options[selectedIndex].label
                        : placeholder}
                </span>
                <CaretDown size={14} weight="bold" className={styles.caret} />
            </button>
            {open && (
                <ul className={styles.list} role="listbox" id={listId}>
                    {options.map((o, i) => (
                        <li
                            key={String(o.value)}
                            id={`${listId}-${i}`}
                            role="option"
                            aria-selected={i === selectedIndex}
                            data-active={i === active || undefined}
                            onPointerEnter={() => setActive(i)}
                            onClick={() => pick(i)}
                        >
                            {o.label}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
