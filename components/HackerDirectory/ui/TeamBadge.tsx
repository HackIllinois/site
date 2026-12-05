import { Check, Clock, User } from "@phosphor-icons/react";
import type { Relation } from "@/util/directory/types";

/** Compact on cards ("3" + person), long on profiles ("Looking for 3" + person). */
export function TeamBadge({
    seeking,
    relation,
    long
}: {
    seeking: number;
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
    return (
        <span
            className={seeking === 0 ? "badge badge-none" : "badge"}
            title={
                seeking === 0
                    ? "Not looking for teammates"
                    : `Looking for ${seeking} more`
            }
        >
            {long ? (
                `Looking for ${seeking}`
            ) : (
                <span aria-label={`Looking for ${seeking}`}>{seeking}</span>
            )}
            <User size={14} weight="fill" />
        </span>
    );
}
