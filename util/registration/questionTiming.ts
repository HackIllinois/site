import type { createActiveTimer } from "../analytics";

type Timing = { openedAt: number; visibleMs: number };
type Checkpoint = Timing & { lastEnd: number };

/** Leave the properties absent if the clock moved backwards or this browser never saw the questions. */
export function questionDurations(saved: Timing | null, now: number) {
    if (!saved) return {};
    const elapsed = now - saved.openedAt;
    if (elapsed < saved.visibleMs) return {};
    return {
        questions_elapsed_ms: elapsed,
        questions_visible_ms: saved.visibleMs
    };
}

/** Keep only times in this browser. No answers, field values or tokens. */
export function createQuestionTiming(userId: string | undefined, year: number) {
    if (!userId) return;
    const key = `hackillinois:questions:${year}:${userId}`;
    let memory: Checkpoint | null = null;
    let inMemoryOnly = false;

    function read(): Checkpoint | null {
        if (inMemoryOnly) return memory;
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return null;
            const value = JSON.parse(raw);
            if (
                Number.isSafeInteger(value.openedAt) &&
                value.openedAt > 0 &&
                Number.isSafeInteger(value.lastEnd) &&
                value.lastEnd >= value.openedAt &&
                Number.isSafeInteger(value.visibleMs) &&
                value.visibleMs >= 0 &&
                value.visibleMs <= value.lastEnd - value.openedAt
            )
                return value;
        } catch {
            // Ignore unreadable data. Registration still works with storage blocked.
            return memory;
        }
        return null;
    }

    function save(value: Checkpoint | null) {
        memory = value;
        if (inMemoryOnly) return;
        try {
            if (value) localStorage.setItem(key, JSON.stringify(value));
            else localStorage.removeItem(key);
        } catch {
            // Storage may be unavailable. Keep timing this visit only.
            inMemoryOnly = true;
        }
    }

    return {
        watch(timer: ReturnType<typeof createActiveTimer>) {
            const now = Date.now();
            if (!read()) save({ openedAt: now, visibleMs: 0, lastEnd: now });
            let counted = 0;
            const checkpoint = () => {
                const saved = read();
                if (!saved) return; // Another tab already submitted.
                const end = Date.now();
                const visible = timer.elapsed();
                // Repeated hides and overlapping tabs must count each interval once.
                const delta = Math.min(visible - counted, end - saved.lastEnd);
                counted = visible;
                if (delta > 0)
                    save({
                        openedAt: saved.openedAt,
                        visibleMs: saved.visibleMs + delta,
                        lastEnd: end
                    });
            };
            document.addEventListener("visibilitychange", checkpoint);
            window.addEventListener("pagehide", checkpoint);
            return () => {
                document.removeEventListener("visibilitychange", checkpoint);
                window.removeEventListener("pagehide", checkpoint);
                checkpoint();
            };
        },
        submitted(submittedUserId: string) {
            if (submittedUserId !== userId) return {};
            const saved = read();
            save(null);
            return questionDurations(saved, Date.now());
        }
    };
}
