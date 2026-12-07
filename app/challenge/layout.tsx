import type { ReactNode } from "react";
import type { Metadata } from "next";
import { rye, specialElite } from "@/theme/challenge-fonts";

export const metadata: Metadata = { title: "HackIllinois | Saloon Rush" };

export default function ChallengeLayout({ children }: { children: ReactNode }) {
    return (
        <div className={`${rye.variable} ${specialElite.variable}`}>
            {children}
        </div>
    );
}
