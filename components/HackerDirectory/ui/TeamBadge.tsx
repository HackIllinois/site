import { Check, Clock, User } from "@phosphor-icons/react";
import { lookingLabel } from "@/util/directory/profile";
import type { Relation } from "@/util/directory/types";

/** Compact on cards ("3" + person), long on profiles ("Looking for 3" + person). */
export function TeamBadge({
    lookingForTeam,
    seeking,
    relation,
    long
}: {
    lookingForTeam: boolean;
    /** How many teammates they want, if they said. */
    seeking: number | null;
    relation: Relation;
    long?: boolean;
}) {
    if (relation === "teammate") {
        return (
            <span
                className="badge badge-teammate"
                title="You've both added each other"
            >
                {long ? (
                    "Teammate"
                ) : (
                    <Check size={14} weight="bold" aria-label="Teammate" />
                )}
                {long ? (
                    <Check size={14} weight="bold" />
                ) : (
                    <User size={14} weight="fill" />
                )}
            </span>
        );
    }
    if (relation === "pending") {
        return (
            <span
                className="badge badge-pending"
                title="Waiting on them to add you back"
            >
                {long ? (
                    "Pending"
                ) : (
                    <Clock size={14} weight="bold" aria-label="Pending" />
                )}
                {long ? (
                    <Clock size={14} weight="bold" />
                ) : (
                    <User size={14} weight="fill" />
                )}
            </span>
        );
    }
    // Only people looking for teammates get the tag
    if (!lookingForTeam) return null;
    const label = lookingLabel(true, seeking);
    return (
        <span className="badge" title={label}>
            {long ? (
                label
            ) : seeking ? (
                <span aria-label={label}>{seeking}</span>
            ) : (
                <span aria-label={label}>Looking</span>
            )}
            <User size={14} weight="fill" />
        </span>
    );
}
