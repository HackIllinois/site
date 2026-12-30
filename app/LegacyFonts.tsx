"use client";

import { jersey, tsukimi } from "@/theme/legacy-fonts";

// The 2026-style pages set these fonts on individual elements. Loading them
// here keeps the woff2 files off the 2027 Frontier pages, including /legal,
// which shares the standard layout but never uses either face.
export default function LegacyFonts({
    children
}: {
    children: React.ReactNode;
}) {
    return (
        <div className={`${tsukimi.variable} ${jersey.variable}`}>
            {children}
        </div>
    );
}
