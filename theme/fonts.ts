import { Inter, Manrope, Montserrat } from "next/font/google";
import { Tsukimi_Rounded } from "next/font/google";
import { Jersey_10 } from "next/font/google";
import { Rye, Special_Elite } from "next/font/google";
import localFont from "next/font/local";

export const montserrat = Montserrat({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-montserrat"
});

export const inter = Inter({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-inter"
});

export const manrope = Manrope({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-manrope"
});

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

// Self-hosted (variable font, weights 200-700, latin subset) so the nav
// buttons don't silently fall back to Arial when the Google Fonts download
// fails while the dev server or build starts. Oswald is OFL-licensed.
export const oswald = localFont({
    src: "./font-files/Oswald-latin-variable.woff2",
    weight: "200 700",
    style: "normal",
    display: "swap",
    variable: "--font-oswald"
});

// Saloon Rush (Pro challenge) signage and wanted-poster type
export const rye = Rye({
    weight: ["400"],
    subsets: ["latin"],
    display: "swap",
    variable: "--font-rye"
});

export const specialElite = Special_Elite({
    weight: ["400"],
    subsets: ["latin"],
    display: "swap",
    variable: "--font-special-elite"
});
