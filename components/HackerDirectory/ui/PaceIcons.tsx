import { Pepper } from "@phosphor-icons/react";
import type { Pace } from "@/util/directory/types";

const COUNT: Record<Pace, number> = { any: 1, mild: 1, medium: 2, maxxed: 3 };

/** "Up for anything" is the one outlined pepper: it hasn't picked a heat yet. */
export function PaceIcons({ pace, size = 22 }: { pace: Pace; size?: number }) {
    return (
        <span
            style={{
                display: "inline-flex",
                gap: 2,
                color: "var(--accent-ink)"
            }}
            aria-hidden
        >
            {Array.from({ length: COUNT[pace] }, (_, i) => (
                <Pepper
                    key={i}
                    size={size}
                    weight={pace === "any" ? "regular" : "fill"}
                />
            ))}
        </span>
    );
}
