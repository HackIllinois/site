import { Jersey_10, Tsukimi_Rounded } from "next/font/google";

// Only the 2026-style pages (RSVP, profile, judges, mentors, ...) use these.
// Keeping them out of the root layout stops every 2027 Frontier page from
// downloading the five Tsukimi Rounded weights and the Jersey face.
export const tsukimi = Tsukimi_Rounded({
    weight: ["300", "400", "500", "600", "700"],
    subsets: ["latin"],
    display: "swap",
    variable: "--font-tsukimi-rounded"
});

export const jersey = Jersey_10({
    weight: ["400"],
    subsets: ["latin"],
    display: "swap",
    variable: "--font-jersey"
});
