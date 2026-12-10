import type { CSSProperties, MouseEvent } from "react";
import { Headshot } from "@/components/HackerDirectory/ui/Headshot";
import { TeamBadge } from "@/components/HackerDirectory/ui/TeamBadge";
import {
    ideaLabel,
    levelLabel,
    notableRoles,
    roleLabel
} from "@/util/directory/profile";
import type { Hacker } from "@/util/directory/types";
import styles from "./directory.module.scss";

type Props = {
    hacker: Hacker;
    href: string;
    onOpen: (e: MouseEvent<HTMLAnchorElement>) => void;
};

export function HackerCard({ hacker, href, onOpen }: Props) {
    const style = { viewTransitionName: `card-${hacker.id}` } as CSSProperties;
    return (
        <a href={href} className={styles.card} onClick={onOpen} style={style}>
            <div className={styles.photo}>
                <Headshot src={hacker.headshot} name={hacker.name} />
                <span className={styles.photoBadge}>
                    <TeamBadge
                        lookingForTeam={hacker.lookingForTeam}
                        seeking={hacker.seeking}
                        relation={hacker.relation}
                    />
                </span>
            </div>
            <div className={styles.name}>
                {hacker.name}
                {hacker.relation === "self" && (
                    <span className={styles.you}>You</span>
                )}
            </div>
            <div className={styles.tags} title={hacker.school ?? undefined}>
                {hacker.school || "School not listed"}
            </div>
            <div className={styles.team}>
                {[
                    levelLabel(hacker.education),
                    ...notableRoles(hacker.roles).map(roleLabel),
                    ideaLabel(hacker.idea)
                ]
                    .filter(Boolean)
                    .join(" • ")}
            </div>
        </a>
    );
}
