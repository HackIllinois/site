import { Caveat } from "next/font/google";

// Stands in for Figma Hand (not a web font) on the testimonial signatures
// and the Howdy note, in both landing layouts.
export const hand = Caveat({
    subsets: ["latin"],
    weight: ["400", "700"],
    variable: "--hand",
    display: "swap"
});
