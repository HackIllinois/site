import { Inter, Manrope, Montserrat } from "next/font/google";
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
