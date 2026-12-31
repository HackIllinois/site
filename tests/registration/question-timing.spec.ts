import { expect, test } from "@playwright/test";
import { questionDurations } from "../../util/registration/questionTiming";

test("a next-day submission reports wall time and visible time separately", () => {
    const openedAt = Date.UTC(2026, 11, 15);
    expect(
        questionDurations(
            { openedAt, visibleMs: 30_000 },
            openedAt + 86_400_000
        )
    ).toEqual({
        questions_elapsed_ms: 86_400_000,
        questions_visible_ms: 30_000
    });
});

test("missing or impossible question times are left out of the event", () => {
    expect(questionDurations(null, 100)).toEqual({});
    expect(questionDurations({ openedAt: 200, visibleMs: 0 }, 100)).toEqual({});
    expect(questionDurations({ openedAt: 10, visibleMs: 200 }, 100)).toEqual(
        {}
    );
});
